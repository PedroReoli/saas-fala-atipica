const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test(
  'oficina limita autores, papéis, vínculos, dados infantis e auditoria',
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
    const path = '/children/child-1/studio'
    const task = {
      id: randomUUID(),
      skill: 'Identificação sintética',
      prompt: 'Mostre a maçã',
      mode: 'picture',
      answer: 'Maçã',
      options: ['Sol', 'Maçã', 'Livro'],
      rounds: 2,
      days: 3,
    }
    await request(path, null, undefined, 401)
    await request(path, manager, undefined, 403)
    await request(path, tutor, task, 403)
    await request(path, kid, task, 403)
    await request(path + '/play', pro, undefined, 403)
    await request(path, peer, undefined, 404)
    for (const bad of [
      { options: ['Sol', 'Sol'] },
      { answer: 'Casa' },
      { days: -1 },
      { rounds: 100 },
      { mode: 'html' },
    ])
      await request(path, pro, { ...task, ...bad }, 400)
    await request(path, pro, task)
    await request(path, pro, task)
    await request(path, pro, { ...task, rounds: 3 }, 409)
    db.exec("INSERT INTO links VALUES('pro-2','child-1',NULL)")
    assert.deepEqual((await request(path, peer)).items, [])
    const { items } = await request(path + '/play', kid)
    assert.deepEqual(items, [{ id: task.id, prompt: task.prompt, options: task.options, mode: 'picture' }])
    const activity = path + '/' + task.id
    await request(activity + '/stop', peer, {}, 404)
    const answer = activity + '/answers'
    const post = { id: randomUUID(), choice: 'Maçã' }
    await request(answer, kid, { ...post, correct: true }, 400)
    await request(answer, kid, { ...post, choice: 'Casa' }, 400)
    await Promise.all([request(answer, kid, post), request(answer, kid, post)])
    await request(answer, kid, { ...post, choice: 'Sol' }, 409)
    assert.equal((await request(answer, kid, { id: randomUUID(), choice: 'Livro' })).correct, false)
    await request(answer, kid, { ...post, id: randomUUID() }, 404)
    assert.equal((await request(answer, kid, post)).correct, true)
    const report = (await request(path, pro)).items[0]
    assert.equal(report.correct, 1)
    assert.equal(report.played, 2)
    assert.equal(report.active, false)
    assert.deepEqual((await request(path + '/play', kid)).items, [])
    const fresh = { ...task, id: randomUUID() }
    await request(path, pro, fresh)
    await request(path + '/' + fresh.id + '/stop', pro, {})
    assert.deepEqual((await request(path + '/play', kid)).items, [])
    await request(path, pro, { ...task, id: randomUUID() })
    db.exec(
      "UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='pro-1'; UPDATE links SET revoked_at=NULL WHERE user_id='pro-1'",
    )
    assert.deepEqual((await request(path + '/play', kid)).items, [])
    assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM audit').all()), /sintética|Mostre a maçã/)
  },
)
