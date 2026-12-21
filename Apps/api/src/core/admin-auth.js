const { randomBytes, randomUUID, createHash } = require('node:crypto')
const { TOTP } = require('otpauth')
const jwt = require('jsonwebtoken')
const { OAuth2Client } = require('google-auth-library')
const { z } = require('zod')
const { transaction } = require('./db')
const { hashPassword, matchesPassword, reserveAttempt } = require('./identity')

const issuer = 'fala-atipica-api'
const audience = 'fala-atipica-admin'
const algorithm = 'HS256'
const digest = (input) => createHash('sha256').update(input).digest('hex')
const config = z.strictObject({
  name: z.string().trim().min(1).max(120).default('Administrador local'),
  email: z.email().max(254),
  password: z.string().min(12).max(256),
  googleSub: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,255}$/)
    .optional(),
})

function factor() {
  const secret = process.env.FALA_ADMIN_TOTP_SECRET
  if (secret === undefined) return { fingerprint: null }
  if (!/^[A-Z2-7]{32}$/.test(secret ?? '')) throw Error('FALA_ADMIN_TOTP_SECRET inválida.')
  return { fingerprint: digest(secret), totp: new TOTP({ secret, period: 30, digits: 6, algorithm: 'SHA1' }) }
}

const custody = require('./custody')
function enrollCustody(db, input, otp, keys) {
  return custody.enroll(db, config.parse(input), otp, factor(), keys)
}
function requestRecovery(db, input) {
  return custody.prepare(db, config.parse(input), factor().fingerprint)
}
async function recoverAdmin(db, input, otp, proof) {
  const { fingerprint, totp } = factor()
  const parsed = config.safeParse(input)
  if (!parsed.success || !totp || !/^\d{6}$/.test(otp ?? ''))
    throw Error('Configuração de recuperação inválida.')
  const { email, password, googleSub } = parsed.data
  const prior = db.prepare('SELECT id,password_hash FROM admin_accounts WHERE email=?').get(email)
  if (await matchesPassword(password, prior?.password_hash)) throw Error('Use uma senha nova.')
  const hash = await custody.candidate(db, prior, password)
  return transaction(db, () => {
    const now = Date.now()
    const account = db
      .prepare('SELECT id,totp_digest FROM admin_accounts WHERE email=? AND password_hash=?')
      .get(email, prior?.password_hash ?? '')
    if (
      !account ||
      account.totp_digest === fingerprint ||
      totp.validate({ token: otp, timestamp: now, window: 0 }) !== 0
    )
      throw Error('Confira a conta, o novo autenticador e o código.')
    custody.authorize(db, account, hash, fingerprint, googleSub, proof)
    db.prepare(
      'UPDATE admin_accounts SET password_hash=?,google_sub=?,totp_digest=?,totp_step=? WHERE id=?',
    ).run(hash, googleSub ?? null, fingerprint, Math.floor(now / 30000), account.id)
    db.prepare('DELETE FROM admin_sessions WHERE admin_id=?').run(account.id)
    db.prepare('UPDATE google_recovery SET invalid_through=max(invalid_through,?) WHERE id=1').run(
      Math.floor(now / 1000),
    )
    db.prepare("INSERT INTO audit(admin_id,action) VALUES (?, 'admin.recovered')").run(account.id)
  })
}

async function bootstrapAdmin(db, input) {
  const { fingerprint } = factor()
  const parsed = config.safeParse(input)
  if (!parsed.success) throw Error('Configuração de administrador inválida.')
  const { name, email, password, googleSub } = parsed.data
  const hash = await hashPassword(password)
  const id = randomUUID()
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM admin_accounts LIMIT 1').get())
      throw Error('Administrador já inicializado.')
    if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email))
      throw Error('Use um e-mail administrativo separado.')
    db.prepare(
      'INSERT INTO admin_accounts(id,name,email,password_hash,google_sub,totp_digest) VALUES (?,?,?,?,?,?)',
    ).run(id, name, email.toLowerCase(), hash, googleSub ?? null, fingerprint)
    db.prepare("INSERT INTO audit(admin_id,action) VALUES (?, 'admin.bootstrap')").run(id)
    return id
  })
}

function createAdminAuth() {
  const configured = process.env.FALA_ADMIN_JWT_SECRET
  if (configured !== undefined && !/^[\w-]{43}$/.test(configured))
    throw Error('FALA_ADMIN_JWT_SECRET inválida.')
  const secret = configured === undefined ? randomBytes(32) : Buffer.from(configured, 'base64url')
  const { fingerprint, totp } = factor()
  const clientId = process.env.FALA_GOOGLE_CLIENT_ID?.trim()
  const google = clientId ? new OAuth2Client() : null

  function authenticate(db, token) {
    let claims
    try {
      claims = jwt.verify(token, secret, { algorithms: [algorithm], issuer, audience, maxAge: '15m' })
    } catch {
      return null
    }
    if (typeof claims.sub !== 'string' || typeof claims.jti !== 'string' || !Number.isInteger(claims.exp))
      return null
    return db
      .prepare(
        `SELECT a.id,a.name,a.email,'admin' role FROM admin_accounts a
      JOIN admin_sessions s ON s.admin_id=a.id WHERE s.jti=? AND a.id=? AND s.expires_at=? AND s.expires_at>? AND a.totp_digest IS ?`,
      )
      .get(claims.jti, claims.sub, claims.exp, Math.floor(Date.now() / 1000), fingerprint)
  }

  function verifyStep(db, id, otp) {
    const timestamp = Date.now()
    const step = Math.floor(timestamp / 30000)
    if (!totp || !otp || totp.validate({ token: otp, timestamp, window: 0 }) !== 0) return false
    return db.prepare('UPDATE admin_accounts SET totp_step=? WHERE id=? AND totp_step<? AND totp_digest=?')
      .run(step, id, step, fingerprint).changes === 1
  }

  function issue(db, account, otp, fail) {
    if (account.totp_digest !== fingerprint || (totp && !verifyStep(db, account.id, otp))) denied(fail)
    const user = { id: account.id, name: account.name, email: account.email, role: 'admin' }
    const now = Math.floor(Date.now() / 1000)
    const exp = now + 900
    const jti = randomUUID()
    const token = jwt.sign({ iat: now, exp }, secret, {
      algorithm,
      issuer,
      audience,
      subject: user.id,
      jwtid: jti,
    })
    db.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').run(now)
    db.prepare('INSERT INTO admin_sessions(jti,admin_id,expires_at) VALUES(?,?,?)').run(jti, user.id, exp)
    return { user, token, expiresAt: new Date(exp * 1000).toISOString() }
  }

  const denied = (fail) => fail(401, 'INVALID_LOGIN', 'Acesso administrativo não autorizado.')
  async function password({ db, body, fail }) {
    const key = digest('admin:' + body.email.toLowerCase())
    if (!reserveAttempt(db, key)) denied(fail)
    const account = db.prepare('SELECT id,password_hash FROM admin_accounts WHERE email=?').get(body.email)
    if (!(await matchesPassword(body.password, account?.password_hash))) denied(fail)
    return () => {
      const current = db
        .prepare('SELECT * FROM admin_accounts WHERE id=? AND password_hash=?')
        .get(account.id, account.password_hash)
      if (!current) denied(fail)
      db.prepare('DELETE FROM login_attempts WHERE account_hash=?').run(key)
      return issue(db, current, body.otp, fail)
    }
  }

  async function exchange({ db, body, fail }) {
    if (!google) fail(503, 'GOOGLE_DISABLED', 'Login Google indisponível.')
    let payload
    try {
      const ticket = await google.verifyIdToken({ idToken: body.idToken, audience: clientId })
      payload = ticket.getPayload()
    } catch {
      denied(fail)
    }
    if (
      !payload ||
      !['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss) ||
      payload.aud !== clientId ||
      (payload.azp && payload.azp !== clientId) ||
      payload.email_verified !== true ||
      typeof payload.email !== 'string' ||
      typeof payload.sub !== 'string' ||
      !Number.isSafeInteger(payload.iat) ||
      !Number.isSafeInteger(payload.exp)
    )
      denied(fail)
    const key = digest('admin:' + payload.email.toLowerCase())
    if (totp && !reserveAttempt(db, key)) denied(fail)
    return () => {
      const now = Math.floor(Date.now() / 1000)
      const floor = db.prepare('SELECT invalid_through FROM google_recovery WHERE id=1').get()
      if (!floor || payload.iat <= floor.invalid_through || payload.iat > now || payload.exp <= now)
        denied(fail)
      const account = db
        .prepare('SELECT * FROM admin_accounts WHERE google_sub=? AND email=?')
        .get(payload.sub, payload.email)
      if (!account) denied(fail)
      db.prepare('DELETE FROM google_exchanges WHERE expires_at<=?').run(now)
      if (
        !db
          .prepare('INSERT INTO google_exchanges VALUES (?,?) ON CONFLICT DO NOTHING')
          .run(digest(body.idToken), payload.exp).changes
      )
        denied(fail)
      if (totp) db.prepare('DELETE FROM login_attempts WHERE account_hash=?').run(key)
      return issue(db, account, body.otp, fail)
    }
  }

  function logout({ db, token, user }) {
    // O token já passou pela validação de assinatura e de sessão na mesma transação.
    const { jti } = jwt.decode(token)
    return {
      revoked:
        db.prepare('DELETE FROM admin_sessions WHERE jti=? AND admin_id=?').run(jti, user.id).changes === 1,
    }
  }
  return { authenticate, password, exchange, logout, verifyStep }
}
module.exports = { bootstrapAdmin, createAdminAuth, recoverAdmin, enrollCustody, requestRecovery }
