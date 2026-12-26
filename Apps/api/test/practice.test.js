const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('prática profissional protege configuração, série mensal e registros da dupla', { timeout: 90000 }, async t => {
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
  const child = '/children/child-1'
  const kids = child + '/practice/difficulty'
  const levels = child + '/care-plan/difficulty'
  const defaults = { min: 1, max: 3, adaptive: false }
  const draft = { revision: null, min: 1, max: 2, adaptive: true }
  assert.deepEqual(await request(kids, kid), defaults)
  await request(levels, null, undefined, 401)
  await request(levels, tutor, draft, 403)
  await request(levels, kid, draft, 403)
  await request(levels, manager, draft, 403)
  await request(levels, peer, draft, 404)
  await request(levels, pro, { ...draft, min: 3 }, 400)
  await request(levels, pro, { ...draft, max: 4 }, 400)
  const saved = await request(levels, pro, draft)
  assert.deepEqual(await request(levels, pro), saved)
  await request(levels, pro, draft, 409)
  assert.deepEqual(await request(kids, kid), { min: 1, max: 2, adaptive: true })

  const plan = child + '/care-plan'
  await request(plan + '/goals', pro, { slot: 1, version: 0, goal: 'Ler', guidance: 'Juntos', game: 'palavras', status: 'active' })
  const obs = { slot: 1, goalVersion: 1, skill: 'Expressão', horizon: 'short', opportunities: 4, occurrences: 3 }
  const id = randomUUID()
  const path = plan + '/observations'
  await request(path, pro, { ...obs, id })
  await request(path, pro, { ...obs, id: randomUUID(), opportunities: 6 })
  await request(path, pro, { ...obs, id: randomUUID(), horizon: 'medium' })
  db.exec("UPDATE skill_observations SET observed_at='2026-12-01T12:00:00.000Z'")
  const months = path + '/' + id + '/months'
  assert.deepEqual((await request(months, pro)).items, [{ month: '2026-12', samples: 2, opportunities: 10, occurrences: 6 }])
  await request(months, tutor, undefined, 403)
  db.exec("INSERT INTO links VALUES ('pro-2','child-1',NULL)")
  await request(months, peer, undefined, 404)
  const team = child + '/team'
  const pair = { first: 'pro-1', second: 'pro-2', channel: null, version: 0, termsVersion: '1' }
  const result = await request(team, tutor, pair)
  const records = team + '/' + result.channel + '/records'
  const query = records + '?kind=meeting'
  const record = { kind: 'meeting', requestId: randomUUID(), title: 'Encontro', detail: 'Detalhe privado', action: 'Rever' }
  await request(records, tutor, record, 403)
  await request(records, pro, { ...record, detail: '' }, 400)
  await request(records, pro, { ...record, action: 'a'.repeat(221) }, 400)
  const receipt = await request(records, pro, record)
  assert.deepEqual(await request(records, pro, record), receipt)
  await request(records, pro, { ...record, title: 'Outro' }, 409)
  const meetings = (await request(query, peer)).items
  assert.equal(meetings.length, 1)
  assert.match(meetings[0].content, /Detalhe privado/)
  assert.equal((await request(records + '?kind=activity', peer)).items.length, 0)
  assert.equal((await request(query + '&before=' + meetings[0].seq, peer)).items.length, 0)
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM audit').all()), /Detalhe privado/)
  await request(team, tutor, { ...pair, channel: result.channel, version: result.version })
  await request(query, peer, undefined, 404)
  await request(records, pro, record, 404)
  db.exec("DELETE FROM team_messages; UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='pro-1'")
  assert.equal(db.prepare('SELECT count(*) n FROM practice_labels').get().n, 0)
  assert.deepEqual(await request(kids, kid), defaults)
})
