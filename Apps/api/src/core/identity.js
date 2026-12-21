const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const { transaction } = require('./db')

const derive = promisify(scrypt)
const sessionDuration = 8 * 60 * 60 * 1000
const attemptWindow = 60 * 1000
const maxAttempts = 5
const algorithm = 'scrypt-32768-8-3'
const digest = value => createHash('sha256').update(value).digest('hex')
const validToken = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)
const validPassword = value => typeof value === 'string' && value.length >= 12 &&
  value.length <= 256 && value.trim().length > 0

function normalizeEmail(value) {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !/^[^@\s\p{Cc}]+@[^@\s\p{Cc}]+$/u.test(email)) return null
  return email
}

function key(password, salt) {
  return derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
}

async function hashPassword(password) {
  if (!validPassword(password)) throw new TypeError('Use uma senha de 12 a 256 caracteres.')
  const salt = randomBytes(16)
  const hash = await key(password, salt)
  return [algorithm, salt.toString('hex'), hash.toString('hex')].join('$')
}

async function matchesPassword(password, stored) {
  const [scheme, salt, hash] = (stored ?? '').split('$')
  const valid = scheme === algorithm && /^[a-f0-9]{32}$/.test(salt) && /^[a-f0-9]{128}$/.test(hash)
  // Fazer o mesmo trabalho de derivação quando não há conta cadastrada.
  const candidate = await key(password, valid ? Buffer.from(salt, 'hex') : randomBytes(16))
  return timingSafeEqual(candidate, valid ? Buffer.from(hash, 'hex') : Buffer.alloc(64)) && valid
}

function audit(db, actor, action, resource = null, requestId = null) {
  db.prepare('INSERT INTO audit (actor_id, action, resource_id, request_id) VALUES (?, ?, ?, ?)').run(actor, action, resource, requestId)
}

async function prepareUser({ id, name, email, role, password }) {
  email = normalizeEmail(email)
  if (!email || typeof id !== 'string' || typeof name !== 'string' ||
      !/^[^\s\p{Cc}]{1,128}$/u.test(id) || /\p{Cc}/u.test(name) ||
      !name.trim() || name.trim().length > 120 || !['kid', 'tutor', 'pro', 'manager'].includes(role)) {
    throw new TypeError('Dados de conta inválidos.')
  }
  const passwordHash = await hashPassword(password)
  return db => {
    db.prepare('INSERT INTO users (id, name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)')
      .run(id, name.trim(), email, role, passwordHash)
    audit(db, null, 'account.created', id)
    return { id, name: name.trim(), email, role }
  }
}

async function createUser(db, input) {
  const insert = await prepareUser(input)
  return transaction(db, insert)
}

function reserveAttempt(db, account) {
  const now = Date.now()
  return transaction(db, () => {
    db.prepare('DELETE FROM login_attempts WHERE until_ms <= ?').run(now)
    const result = db.prepare(`INSERT INTO login_attempts (account_hash, attempts, until_ms)
      VALUES (?, 1, ?) ON CONFLICT(account_hash) DO UPDATE
      SET attempts = attempts + 1 WHERE attempts < ?`).run(account, now + attemptWindow, maxAttempts)
    return result.changes === 1
  })
}

async function login(db, email, password, requestId, otp, client) {
  email = normalizeEmail(email)
  if (!email || !validPassword(password)) return null
  const account = digest(email)
  if (!reserveAttempt(db, account)) return null
  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email)
  if (!await matchesPassword(password, row?.password_hash)) {
    if(!requestId) audit(db, null, 'login.denied')
    return null
  }
  return transaction(db, () => {
    // O reset pode ter ocorrido enquanto o scrypt estava em execução.
    const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ? AND password_hash = ? AND NOT EXISTS (SELECT 1 FROM blocked_accounts WHERE user_id=users.id)')
      .get(row.id, row.password_hash)
    if (!user) return null
    const now = Date.now()
    if (!require('./workforce-mfa').consume(db, user, otp, now)) {
      audit(db, user.id, 'login.mfa.invalid', null, requestId)
      return null
    }
    const token = randomBytes(32).toString('base64url')
    const expiry = now + sessionDuration
    db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(now)
    db.prepare('DELETE FROM login_attempts WHERE account_hash = ?').run(account)
    db.prepare('INSERT INTO auth_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .run(digest(token), user.id, now, expiry)
    if (client) db.prepare('UPDATE session_devices SET client=?,release=? WHERE session_hash=?')
      .run(client.app, client.release, digest(token))
    audit(db, user.id, 'login.accepted', null, requestId)
    return { token, user: { ...user }, expiresAt: new Date(expiry).toISOString() }
  })
}

function authenticate(db, token) {
  if (!validToken(token)) return null
  const user = db.prepare(`SELECT u.id, u.name, u.email, u.role FROM users u
    JOIN auth_sessions s ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND NOT EXISTS (SELECT 1 FROM blocked_accounts WHERE user_id=u.id)`)
    .get(digest(token), Date.now())
  return user ? { ...user } : null
}

function logout(db, token, requestId) {
  if (!validToken(token)) return false
  return transaction(db, () => {
    const session = db.prepare('DELETE FROM auth_sessions WHERE token_hash = ? RETURNING user_id').get(digest(token))
    if (!session) return false
    audit(db, session.user_id, 'logout', null, requestId)
    return true
  })
}

// Somente para operador autorizado. O id identifica o destinatário da alteração.
async function resetPassword(db, id, password) {
  const passwordHash = await hashPassword(password)
  return transaction(db, () => {
    const user = db.prepare('UPDATE users SET password_hash = ? WHERE id = ? RETURNING email').get(passwordHash, id)
    if (!user) return false
    db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').run(id)
    db.prepare('DELETE FROM login_attempts WHERE account_hash = ?').run(digest(user.email))
    audit(db, null, 'password.reset', id)
    return true
  })
}

function revokeOthers(db, userId, token) {
  return db.prepare('DELETE FROM auth_sessions WHERE user_id=? AND token_hash<>? AND expires_at>?')
    .run(userId, digest(token), Date.now()).changes
}

module.exports = { revokeOthers, reserveAttempt, hashPassword, matchesPassword, prepareUser, createUser, login, authenticate, logout, resetPassword }
