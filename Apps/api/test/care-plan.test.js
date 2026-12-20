const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('plano limita autores, papéis, vínculos, dados infantis e auditoria', { timeout: 90000 }, async t => {
  const db = openDatabase(':memory:')
  const password = randomUUID()
  await seed(db, password)
  const { server, io } = createService(db)
  t.after(async () => { await io.close(); db.close() })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  async function request(path, token, body, status = 200) {
    const res = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(body),
    })
    assert.equal(res.status, status)
    return (await res.json()).data
  }
  const login = async id => (await request('/login', null, { email: id + '@example.invalid', password })).token
  const [pro, tutor, kid, peer, manager] = await Promise.all(['pro-1', 'tutor-1', 'kid-1', 'pro-2', 'manager-1'].map(login))
  const path = '/children/child-1/care-plan'
  const games = '/children/child-1/recommendations'
  const goal = { goal: 'Escolher figuras', guidance: 'Orientação sintética', game: 'palavras', status: 'active', version: 0 }
  await request(path, null, undefined, 401)
  await request(path, peer, undefined, 404)
  await request(path, tutor, goal, 403)
  await request(path, manager, undefined, 403)
  await request(path, kid, undefined, 403)
  await request(games, tutor, undefined, 403)
  for (const field of [{ note: 'Privada' }, { proId: 'pro-2' }, { game: 'falso' }, { goal: ' ' },
    { guidance: 'x'.repeat(501) }, { version: -1 }]) await request(path, pro, { ...goal, ...field }, 400)
  const saved = await request(path, pro, goal)
  await request(path, pro, goal, 409)
  assert.equal(saved.version, 1)
  assert.deepEqual((await request(path, tutor)).items, [saved])
  assert.deepEqual(await request(games, kid), { games: ['palavras'] })
  db.exec("INSERT INTO links VALUES ('pro-2','child-1',NULL)")
  assert.deepEqual((await request(path, peer)).items, [saved])
  await request(path, peer, { ...goal, version: 1 }, 409)
  await request(path, peer, goal)
  assert.deepEqual(await request(games, kid), { games: ['palavras'] })
  await request(path, peer, { ...goal, version: 1, status: 'paused' })
  assert.deepEqual((await request(path, tutor)).items, [saved])
  assert.equal((await request(path, peer)).items.length, 2)
  await request(path, pro, { ...goal, version: 1, status: 'completed' })
  assert.deepEqual(await request(games, kid), { games: [] })
  await request(path, pro, { ...goal, version: 2 })
  db.exec("UPDATE pro_licenses SET expires_at='2000-01-01T00:00:00.000Z' WHERE pro_id='pro-1'")
  assert.deepEqual(await request(games, kid), { games: [] })
  assert.deepEqual((await request(path, tutor)).items, [])
  await request(path, pro, undefined, 404)
  db.exec("UPDATE pro_licenses SET expires_at='2099-01-01T00:00:00.000Z' WHERE pro_id='pro-1'")
  db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='pro-1'")
  db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='pro-1'")
  assert.deepEqual((await request(path, tutor)).items, [])
  assert.equal((await request(path, pro)).items[0].status, 'paused')
  const audit = db.prepare("SELECT * FROM audit WHERE action LIKE '%care-plan%'").all()
  assert.ok(audit.some(a => a.action.endsWith('.active') && a.resource_id === 'child-1' && a.actor_id === 'pro-1'))
  assert.doesNotMatch(JSON.stringify(audit), /Orientação sintética|Escolher figuras/)
})
