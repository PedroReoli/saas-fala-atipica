const { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto')
const { Secret, TOTP } = require('otpauth')

function key() {
  const value = process.env.FALA_MFA_KEY
  if (!/^[\w-]{43}$/.test(value ?? '') || Buffer.from(value, 'base64url').toString('base64url') !== value ||
    value === process.env.FALA_ADMIN_JWT_SECRET) throw Error('Configure uma FALA_MFA_KEY exclusiva de 32 bytes.')
  return Buffer.from(value, 'base64url')
}

function issue(db, id) {
  const secret = new Secret({ size: 20 }).base32
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(id))
  const ciphertext = Buffer.concat([cipher.update(secret, 'ascii'), cipher.final()])
  db.prepare(`INSERT INTO workforce_mfa(user_id,iv,ciphertext,tag) VALUES (?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET iv=excluded.iv,ciphertext=excluded.ciphertext,
    tag=excluded.tag,last_step=-1`).run(id, iv, ciphertext, cipher.getAuthTag())
  db.prepare('DELETE FROM auth_sessions WHERE user_id=?').run(id)
  return { id, secret }
}

function consume(db, user, token, now) {
  if (!['manager', 'pro'].includes(user.role)) return true
  const row = db.prepare('SELECT * FROM workforce_mfa WHERE user_id=?').get(user.id)
  // Somente o ambiente sintético sem chave permite iniciar sem cadastro.
  if (!row) return process.env.FALA_MFA_KEY === undefined && process.env.NODE_ENV !== 'production'
  const step = Math.floor(now / 30000)
  if (!token || row.last_step >= step) return false
  const cipher = createDecipheriv('aes-256-gcm', key(), row.iv)
  cipher.setAAD(Buffer.from(user.id))
  cipher.setAuthTag(row.tag)
  const secret = Buffer.concat([cipher.update(row.ciphertext), cipher.final()]).toString('ascii')
  const totp = new TOTP({ secret, period: 30, digits: 6, algorithm: 'SHA1' })
  if (totp.validate({ token, timestamp: now, window: 0 }) !== 0) return false
  return db.prepare('UPDATE workforce_mfa SET last_step=? WHERE user_id=? AND last_step<?')
    .run(step, user.id, step).changes === 1
}

module.exports = { issue, consume, key }
