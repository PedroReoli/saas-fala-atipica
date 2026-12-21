const { createPublicKey, createHash, randomUUID, verify } = require('node:crypto')
const { transaction } = require('./db')
const { matchesPassword, hashPassword } = require('./identity')

const reject = () => {
  throw Error('Autorização de custódia inválida.')
}
const digest = (value) => createHash('sha256').update(value).digest('hex')
const pending = (db, id) => db.prepare('SELECT * FROM admin_custody WHERE admin_id=?').get(id)

function publicKey(pem) {
  if (typeof pem !== 'string' || pem.length > 256 || !pem.startsWith('-----BEGIN PUBLIC KEY-----')) reject()
  const key = createPublicKey(pem)
  if (key.asymmetricKeyType !== 'ed25519') reject()
  return key.export({ type: 'spki', format: 'pem' })
}

async function enroll(db, input, otp, factor, keys) {
  const first = publicKey(keys.first)
  const second = publicKey(keys.second)
  if (first === second || !factor.totp || !/^\d{6}$/.test(otp ?? '')) reject()
  const row = db.prepare('SELECT * FROM admin_accounts WHERE email=?').get(input.email)
  if (!row || !(await matchesPassword(input.password, row.password_hash))) reject()
  transaction(db, () => {
    const now = Date.now(),
      step = Math.floor(now / 30000)
    if (
      factor.totp.validate({ token: otp, timestamp: now, window: 0 }) !== 0 ||
      !db
        .prepare(
          'UPDATE admin_accounts SET totp_step=? WHERE id=? AND password_hash=? AND totp_digest=? AND totp_step<?',
        )
        .run(step, row.id, row.password_hash, factor.fingerprint, step).changes
    )
      reject()
    db.prepare('INSERT INTO admin_custody(admin_id,first_key,second_key) VALUES(?,?,?)').run(
      row.id,
      first,
      second,
    )
    db.prepare("INSERT INTO audit(admin_id,action) VALUES(?,'admin.custody.enrolled')").run(row.id)
  })
}

async function prepare(db, input, fingerprint) {
  const row = db.prepare('SELECT * FROM admin_accounts WHERE email=?').get(input.email)
  if (
    !row ||
    !pending(db, row.id) ||
    !fingerprint ||
    row.totp_digest === fingerprint ||
    (await matchesPassword(input.password, row.password_hash))
  )
    reject()
  const hash = await hashPassword(input.password)
  return transaction(db, () => {
    if (
      !db
        .prepare('SELECT 1 FROM admin_accounts WHERE id=? AND password_hash=?')
        .get(row.id, row.password_hash)
    )
      reject()
    const deadline = Date.now() + 900000
    const id = randomUUID()
    const challenge = JSON.stringify({
      operation: 'fala.admin.recovery.v1',
      id,
      admin: row.id,
      deadline,
      previous: row.totp_digest,
      next: fingerprint,
      google: digest(input.googleSub ?? ''),
      password: digest(hash),
    })
    db.prepare('UPDATE admin_custody SET challenge=?,pending_hash=?,deadline=? WHERE admin_id=?').run(
      challenge,
      hash,
      deadline,
      row.id,
    )
    db.prepare("INSERT INTO audit(admin_id,action,resource_id) VALUES(?,'admin.custody.requested',?)").run(
      row.id,
      id,
    )
    return challenge
  })
}

async function candidate(db, account, password) {
  const row = pending(db, account?.id ?? '')
  if (!row) return hashPassword(password)
  if (!row.challenge || row.deadline <= Date.now() || !(await matchesPassword(password, row.pending_hash)))
    reject()
  return row.pending_hash
}

function authorize(db, account, hash, fingerprint, google, proof) {
  const row = pending(db, account.id)
  if (!row) return
  if (!row.challenge || row.deadline <= Date.now() || row.pending_hash !== hash) reject()
  const payload = JSON.parse(row.challenge)
  if (
    payload.operation !== 'fala.admin.recovery.v1' ||
    payload.admin !== account.id ||
    payload.deadline !== row.deadline ||
    payload.previous !== account.totp_digest ||
    payload.next !== fingerprint ||
    payload.google !== digest(google ?? '') ||
    payload.password !== digest(hash)
  )
    reject()
  const bytes = Buffer.from(row.challenge)
  for (const [key, sig] of [
    [row.first_key, proof?.first],
    [row.second_key, proof?.second],
  ]) {
    if (
      typeof sig !== 'string' ||
      !/^[A-Za-z0-9+/]{86}==$/.test(sig) ||
      !verify(null, bytes, key, Buffer.from(sig, 'base64'))
    )
      reject()
  }
  db.prepare('UPDATE admin_custody SET challenge=NULL,pending_hash=NULL,deadline=NULL WHERE admin_id=?').run(
    account.id,
  )
  db.prepare("INSERT INTO audit(admin_id,action,resource_id) VALUES(?,'admin.custody.approved',?)").run(
    account.id,
    payload.id,
  )
}
module.exports = { enroll, prepare, candidate, authorize }
