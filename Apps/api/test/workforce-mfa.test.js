const test = require('node:test')
const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { TOTP } = require('otpauth')
const { openDatabase, transaction } = require('../src/core/db')
const { consume, issue, key } = require('../src/core/workforce-mfa')

function setup(t) {
  const prior = process.env
  process.env = { NODE_ENV: 'production', FALA_MFA_KEY: randomBytes(32).toString('base64url') }
  const db = openDatabase(':memory:')
  t.after(() => {
    db.close()
    process.env = prior
  })
  for (const id of ['one', 'two']) {
    db.prepare("INSERT INTO users VALUES (?, ?, ?, 'pro', 'disabled')").run(id, id + '@example.invalid', id)
  }
  return db
}

test('exige uma chave válida e separada da assinatura administrativa', t => {
  setup(t)
  const valid = process.env.FALA_MFA_KEY
  assert.equal(key().length, 32)
  process.env.FALA_ADMIN_JWT_SECRET = valid
  assert.throws(key, /FALA_MFA_KEY/)
  delete process.env.FALA_MFA_KEY
  assert.throws(key, /FALA_MFA_KEY/)
  process.env.FALA_MFA_KEY = 'curta'
  assert.throws(key, /FALA_MFA_KEY/)
})

test('a confirmação é transacional e o código de um intervalo só pode ser consumido uma vez', t => {
  const db = setup(t)
  const { secret } = transaction(db, () => issue(db, 'one'))
  const now = 1800000000000
  const otp = new TOTP({ secret }).generate({ timestamp: now })
  const check = () => consume(db, { id: 'one', role: 'pro' }, otp, now)
  assert.throws(() => transaction(db, () => {
    assert.equal(check(), true)
    throw Error('operação interrompida')
  }), /interrompida/)
  assert.equal(check(), true)
  assert.equal(check(), false)
})

test('recusa segredo de outra conta e chave de serviço trocada', t => {
  const db = setup(t)
  const { secret } = transaction(db, () => issue(db, 'one'))
  const now = 1800000000000
  const otp = new TOTP({ secret }).generate({ timestamp: now })
  db.exec("INSERT INTO workforce_mfa SELECT 'two',iv,ciphertext,tag,last_step FROM workforce_mfa WHERE user_id='one'")
  assert.throws(() => consume(db, { id: 'two', role: 'pro' }, otp, now))
  process.env.FALA_MFA_KEY = randomBytes(32).toString('base64url')
  assert.throws(() => consume(db, { id: 'one', role: 'pro' }, otp, now))
  assert.equal(db.prepare('SELECT max(last_step) step FROM workforce_mfa').get().step, -1)
})
