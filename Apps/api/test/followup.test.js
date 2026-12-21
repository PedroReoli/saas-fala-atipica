const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test(
  'acompanhamento limita autores, papéis, vínculos, dados infantis e auditoria',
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
    const [pro, tutor, kid, peer, manager] = await Promise.all(
      ['pro-1', 'tutor-1', 'kid-1', 'pro-2', 'manager-1'].map(login),
    )
    const root = '/children/child-1',
      path = root + '/followup'
    await request(path, tutor, undefined, 403)
    await request('/waiting', manager, undefined, 403)
    await request(path, kid, undefined, 403)
    await request(path, peer, undefined, 404)
    db.exec("INSERT INTO links VALUES ('pro-2','child-1',NULL)")
    await request(path + '/waiting', pro, { waiting: true })
    await request(path + '/waiting', pro, { waiting: true })
    assert.equal((await request('/waiting', pro)).items.length, 1)
    assert.deepEqual((await request('/waiting', peer)).items, [])
    assert.equal((await request(path, pro)).waiting, true)
    const series = root + '/appointments/series'
    const past = { startsAt: '2020-01-01T10:00:00.000Z', durationMinutes: 30 }
    const future = { ...past, startsAt: '2098-01-01T10:00:00.000Z' }
    await request(series, tutor, { slots: [past, future] }, 403)
    await request(series, pro, { slots: [past, past] }, 409)
    assert.deepEqual((await request(root + '/appointments', pro)).items, [])
    await request(series, pro, { slots: [past, future] })
    const [before, next] = (await request(root + '/appointments', pro)).items
    await request(path + '/' + next.id + '/absence', pro, { version: 1 }, 409)
    const absence = path + '/' + before.id + '/absence'
    await request(absence, peer, { version: 1 }, 404)
    await request(absence, pro, { version: 1 })
    await request(absence, pro, { version: 1 }, 409)
    db.exec(
      "INSERT INTO attempts VALUES('try','child-1','kid-1','sample','palavras','Palavras',1,1,0,3,strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 minute'))",
    )
    const report = await request(path, pro)
    assert.equal(report.games, 1)
    assert.equal(report.events.length, 2)
    assert.equal(report.events[1].label, 'Falta registrada')
    assert.equal((await request(path, peer)).events.length, 1)
    db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='pro-1'")
    assert.deepEqual((await request('/waiting', pro)).items, [])
  },
)
