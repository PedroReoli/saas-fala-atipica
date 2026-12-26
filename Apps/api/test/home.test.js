const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('calendário doméstico privado, semana, limites, revogação e descarte', { timeout: 90000 }, async (t) => {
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
  async function request(path, token, body, status = 200, method) {
    const res = await fetch(base + path, {
      method: method ?? (body ? 'POST' : 'GET'),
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
  const [pro, tutor, other] = await Promise.all(['pro-1', 'tutor-1', 'tutor-2'].map(login))
  const path = '/children/child-1/home'
  const read = path + '?from=2026-12-29'
  const item = { requestId: randomUUID(), kind: 'event', day: '2027-01-04', starts: '12:00', content: 'Acontecimento privado' }
  await request(read, null, undefined, 401)
  await request(read, pro, undefined, 403)
  await request(path, other, item, 404)
  await request(path, tutor, { ...item, day: '2027-02-29' }, 400)
  await request(path, tutor, { ...item, starts: '24:00' }, 400)
  const receipt = await request(path, tutor, item)
  assert.deepEqual(await request(path, tutor, item), receipt)
  await request(path, tutor, { ...item, kind: 'activity' }, 409)
  await request(path, tutor, { ...item, requestId: randomUUID(), kind: 'activity', day: '2027-01-05' })
  assert.equal((await request(read, tutor)).items.length, 1)
  db.exec("INSERT INTO links VALUES('tutor-2','child-1',NULL)")
  assert.deepEqual((await request(read, other)).items, [])
  const remove = path + '/' + receipt.id
  await request(remove, other, undefined, 404, 'DELETE')
  for (let i = 0; i < 9; i++) await request(path, tutor, { ...item, requestId: randomUUID() })
  await request(path, tutor, { ...item, requestId: randomUUID() }, 409)
  await request(remove, tutor, undefined, 200, 'DELETE')
  await request(path, tutor, item, 409)
  assert.equal((await request(read, tutor)).items.length, 9)
  assert.equal(db.prepare('SELECT day FROM home_entries WHERE id=?').get(receipt.id).day, null)
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM audit').all()), /Acontecimento privado/)
  db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='tutor-1'")
  await request(read, tutor, undefined, 404)
})
