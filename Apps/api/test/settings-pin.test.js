const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test(
  'PIN protege ajustes sem expor segredo, exceder limites ou atravessar vínculos',
  { timeout: 90000 },
  async (t) => {
    const db = openDatabase(':memory:')
    const password = randomUUID()
    await seed(db, password)
    const { server, io } = createService(db)
    t.after(async () => {
      await io.close()
      db.close()
    })
    await once(server.listen(0, '127.0.0.1'), 'listening')
    const base = 'http://127.0.0.1:' + server.address().port + '/api/v1'
    async function request(path, token, body, status = 200) {
      const res = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify(body),
      })
      assert.equal(res.status, status)
      return (await res.json()).data
    }
    const login = async (id) =>
      (await request('/login', null, { email: id + '@example.invalid', password })).token
    const [tutor, kid, pro] = await Promise.all(['tutor-1', 'kid-1', 'pro-1'].map(login))
    const path = '/children/child-1/settings-pin'
    const verify = path + '/verify'
    const good = { pin: '087291' }
    await request(path, null, undefined, 401)
    await request(path, pro, good, 403)
    await request(path, kid, good, 403)
    await request(verify, tutor, good, 403)
    await request('/children/child-2/settings-pin', tutor, good, 404)
    await request('/children/child-2/settings-pin/verify', kid, good, 404)
    for (const pin of [1, '111', '1234567', 'abcdef', ' 12345', '12345\n'])
      await request(path, tutor, { pin }, 400)
    assert.deepEqual(await request(path, kid), { enabled: false })
    assert.deepEqual(await request(path, tutor, good), { enabled: true })
    assert.deepEqual(await request(path, kid), { enabled: true })
    const hash = db.prepare('SELECT pin_hash FROM settings_pins').get().pin_hash
    assert.match(hash, /^scrypt-/)
    assert.deepEqual(await request(verify, kid, good), { verified: true })
    await request(path, tutor, { pin: '091372' })
    await request(verify, kid, good, 403)
    await request(verify, kid, { pin: '091372' })
    await request(verify, kid, good, 403)
    await request(verify, kid, good, 403)
    await request(verify, kid, { pin: '091372' }, 429)
    assert.deepEqual(await request(path, tutor, { pin: null }), { enabled: false })
    assert.deepEqual(await request(path, kid), { enabled: false })
    assert.equal(db.prepare('SELECT * FROM settings_pins').get(), undefined)
    const audit = db.prepare("SELECT * FROM audit WHERE action LIKE '%settings-pin%'").all()
    assert.ok(audit.some((row) => row.action.endsWith('.removed')))
    assert.ok(audit.some((row) => row.action.endsWith('.configured')))
    assert.ok(audit.some((row) => row.action.startsWith('denied.403')))
    assert.doesNotMatch(JSON.stringify(audit), /087291|091372|scrypt-/)
  },
)
