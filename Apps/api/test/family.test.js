const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('diário privado, álbum, rotinas e revogação por destinatário', { timeout: 90000 }, async (t) => {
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
  const [pro, tutor, kid, peer, manager] = await Promise.all(
    ['pro-1', 'tutor-1', 'kid-1', 'pro-2', 'manager-1'].map(login),
  )
  const guardian = await login('tutor-2')
  const path = '/children/child-1/family'
  const read = (section, person = tutor) => request(path + '?section=' + section, person).then((v) => v.items)
  const journal = { requestId: randomUUID(), kind: 'feeling', content: 'Uma memória privada' }
  await request(path, guardian, journal, 404)
  for (const token of [pro, kid, manager, peer]) await request(path, token, journal, 403)
  await request(path, tutor, { ...journal, recipient: 'tutor-2@example.invalid' }, 400)
  await request(path, tutor, { ...journal, content: ' ' }, 400)
  const saved = await request(path, tutor, journal)
  assert.deepEqual(await request(path, tutor, journal), saved)
  await request(path, tutor, { ...journal, content: 'outra' }, 409)
  const routine = {
    kind: 'routine',
    content: 'Ler um livro',
    starts: '20:15',
    recipient: 'tutor-2@example.invalid',
    requestId: randomUUID(),
  }
  await request(path, tutor, routine, 409)
  db.exec("INSERT INTO links VALUES('tutor-2','child-1',NULL)")
  assert.equal((await read('journal')).length, 1)
  assert.deepEqual(await read('journal', guardian), [])
  const step = await request(path, tutor, routine)
  assert.equal((await read('routine', guardian))[0].mine, false)
  await request(path + '/' + step.id, guardian, { action: 'erase' }, 404, 'PATCH')
  await request(path + '/' + step.id, tutor, { action: 'revoke' }, 200, 'PATCH')
  assert.deepEqual(await read('routine', guardian), [])
  await request(path, tutor, routine, 409)
  await request(path, tutor, { ...routine, starts: '25:01' }, 400)
  await request(path, tutor, { ...routine, requestId: randomUUID() })
  db.exec(
    "UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='tutor-2'; UPDATE links SET revoked_at=NULL WHERE user_id='tutor-2'",
  )
  assert.deepEqual(await read('routine', guardian), [])
  await request(path + '/' + saved.id, tutor, { action: 'erase' }, 200, 'PATCH')
  assert.deepEqual(await read('journal'), [])
  await request(path, tutor, journal, 409)
  for (let i = 0; i < 21; i++)
    await request(path, tutor, { ...journal, kind: 'achievement', requestId: randomUUID() })
  assert.equal((await read('album')).length, 20)
  assert.equal((await request(path + '?section=album&offset=20', tutor)).items.length, 1)
  assert.deepEqual(await read('album', guardian), [])
  assert.doesNotMatch(
    JSON.stringify(db.prepare('SELECT * FROM audit').all()),
    /memória privada|Ler um livro|example.invalid/,
  )
})
