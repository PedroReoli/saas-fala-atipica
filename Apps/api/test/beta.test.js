const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { createService } = require('../server')

test('piloto exige convite e aceite, limita avaliações e protege identidades', async (t) => {
  const db = openDatabase(':memory:')
  const password = randomUUID()
  await seed(db, password)
  const credentials = { email: 'admin@example.invalid', password }
  await bootstrapAdmin(db, credentials)
  const { io, server } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  async function request(path, token, body, status = 200, method = body ? 'POST' : 'GET') {
    const r = await fetch(origin + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    })
    const result = await r.json()
    assert.equal(r.status, status, path + ' ' + JSON.stringify(result.error))
    return result.data
  }
  const admin = (await request('/admin/login', null, credentials)).token
  const login = async (id) =>
    (await request('/login', null, { email: id + '@example.invalid', password })).token
  const tutor = await login('tutor-1')
  const pro = await login('pro-1')
  const staff = (body, status) => request('/admin/beta', admin, body, status)
  const participant = (body, status) => request('/beta', tutor, body, status)
  const invite = { action: 'invite', email: 'tutor-1@example.invalid' }
  const accept = { action: 'accept', revision: 1 }
  const feedback = { action: 'feedback', revision: 2, rating: 4, category: 'navigation', requestId: randomUUID() }
  await request('/beta', null, undefined, 401)
  await request('/beta', await login('kid-1'), undefined, 403)
  await request('/admin/beta', tutor, invite, 401)
  await staff({ ...invite, email: 'kid-1@example.invalid' }, 404)
  await participant(accept, 409)
  await staff(invite)
  await staff(invite, 409)
  assert.equal((await participant()).state, 'invited')
  await participant({ ...feedback, revision: 1 }, 403)
  assert.equal((await participant(accept)).state, 'active')
  await participant(accept, 409)
  await participant({ ...feedback, note: 'Texto privado' }, 400)
  await participant({ ...feedback, rating: 6 }, 400)
  const first = await participant(feedback)
  const id = first.items[0].id
  assert.deepEqual(await participant(feedback), first)
  await participant({ ...feedback, rating: 1 }, 409)
  assert.deepEqual((await request('/beta', pro)).items, [])
  const queue = await request('/admin/beta?section=new', admin)
  assert.deepEqual(queue.items, first.items)
  assert.deepEqual(queue.members, [])
  await staff({ action: 'resolve', id }, 409)
  await staff({ action: 'review', id })
  await staff({ action: 'resolve', id })
  assert.equal((await participant()).items[0].status, 'resolved')
  for (let i = 1; i < 10; i++) await participant({ ...feedback, requestId: randomUUID() })
  await participant({ ...feedback, requestId: randomUUID() }, 429)
  const member = (await staff()).members[0]
  assert.equal(member.total, 10)
  await staff({ action: 'suspend', id: member.id, revision: 1 }, 409)
  await staff({ action: 'suspend', id: member.id, revision: 2 })
  await participant({ ...feedback, revision: 3 }, 403)
  await staff({ action: 'reinvite', id: member.id, revision: 3 })
  assert.equal((await participant({ action: 'decline', revision: 4 })).state, 'declined')
  await staff({ action: 'reinvite', id: member.id, revision: 5 })
  await participant({ ...accept, revision: 6 })
  assert.equal((await participant({ action: 'leave', revision: 7 })).state, 'declined')
  const audit = JSON.stringify(db.prepare("SELECT * FROM audit WHERE action LIKE '%beta%'").all())
  assert.match(audit, /post_admin_beta.suspend/)
  assert.doesNotMatch(audit, /Texto privado|example.invalid|navigation/)
})
