const assert = require('node:assert/strict')
const { test } = require('node:test')
const { generateKeyPairSync, randomUUID, sign } = require('node:crypto')
const { Secret, TOTP } = require('otpauth')
const { bootstrapAdmin, recoverAdmin, enrollCustody, requestRecovery } = require('../src/core/admin-auth')
const { openDatabase } = require('../src/core/db')
const pair = () => generateKeyPairSync('ed25519')
const pem = (pair) => pair.publicKey.export({ type: 'spki', format: 'pem' })
const approve = (message, pair) => sign(null, Buffer.from(message), pair.privateKey).toString('base64')
test(
  'custódia exige duas aprovações distintas, integrais e atuais sem reativar as antigas',
  { timeout: 120000 },
  async (t) => {
    const before = process.env.FALA_ADMIN_TOTP_SECRET
    const db = openDatabase(':memory:')
    t.after(() => {
      db.close()
      if (before === undefined) delete process.env.FALA_ADMIN_TOTP_SECRET
      else process.env.FALA_ADMIN_TOTP_SECRET = before
    })
    let now = Date.now()
    t.mock.method(Date, 'now', () => now)
    const issue = () => {
      const secret = new Secret({ size: 20 }).base32
      process.env.FALA_ADMIN_TOTP_SECRET = secret
      return () => new TOTP({ secret }).generate({ timestamp: now })
    }
    const current = issue()
    const account = { email: 'admin@example.invalid', password: randomUUID() }
    await bootstrapAdmin(db, account)
    const a = pair(),
      b = pair()
    const keys = { first: pem(a), second: pem(b) }
    await assert.rejects(enrollCustody(db, account, current(), { first: pem(a), second: pem(a) }))
    await assert.rejects(enrollCustody(db, { ...account, password: randomUUID() }, current(), keys))
    await enrollCustody(db, account, current(), keys)
    await assert.rejects(enrollCustody(db, account, current(), keys))
    const next = issue()
    const proposal = { ...account, password: randomUUID() }
    await assert.rejects(recoverAdmin(db, proposal, next()))
    const first = await requestRecovery(db, proposal)
    const proof = (message) => ({ first: approve(message, a), second: approve(message, b) })
    now += 16 * 60000
    await assert.rejects(recoverAdmin(db, proposal, next(), proof(first)))
    const actual = await requestRecovery(db, proposal)
    await assert.rejects(recoverAdmin(db, proposal, next(), proof(first)))
    await assert.rejects(
      recoverAdmin(db, proposal, next(), { first: approve(actual, a), second: approve(actual, a) }),
    )
    await assert.rejects(recoverAdmin(db, { ...proposal, googleSub: 'x' }, next(), proof(actual)))
    await assert.rejects(recoverAdmin(db, { ...proposal, password: randomUUID() }, next(), proof(actual)))
    await recoverAdmin(db, proposal, next(), proof(actual))
    assert.equal(db.prepare('SELECT challenge FROM admin_custody').get().challenge, null)
    assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='admin.custody.approved'").get().n, 1)
    const third = issue()
    await assert.rejects(recoverAdmin(db, account, third(), proof(actual)))
  },
)
