const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { createUser, login } = require('../src/core/identity')
test('privacidade exige titular autenticado e transições administrativas em ordem', async (t) => {
  const db = openDatabase(':memory:')
  const { server, io } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const password = randomUUID()
  async function call(path, status, token, body, method = body ? 'POST' : 'GET') {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/' + path, {
      method,
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    })
    assert.equal(response.status, status)
    return (await response.json()).data
  }
  const tokens = []
  for (const role of ['tutor', 'kid', 'pro']) {
    const email = role + '@example.invalid'
    await createUser(db, { id: role, role, name: role, email, password })
    tokens.push((await login(db, email, password)).token)
  }
  const [tutor, kid, pro] = tokens
  const email = 'admin@example.invalid'
  await bootstrapAdmin(db, { email, password })
  const { token } = await call('admin/login', 200, null, { email, password })
  await call('privacy', 401)
  await call('privacy', 403, kid)
  await call('admin/privacy', 401, tutor)
  await call('privacy', 400, tutor, { kind: 'remove', accountId: 'pro' })
  const open = () => call('privacy', 200, tutor, { kind: 'remove' })
  const [a, b] = await Promise.all([open(), open()])
  assert.equal(a.id, b.id)
  assert.equal((await call('privacy', 200, pro)).total, 0)
  const url = 'admin/privacy/' + a.id
  await call(url, 409, token, { action: 'answered' }, 'PATCH')
  await call(url, 200, token, { action: 'review' }, 'PATCH')
  await call(url, 409, token, { action: 'review' }, 'PATCH')
  await call(url, 200, token, { action: 'answered' }, 'PATCH')
  assert.equal((await call('privacy', 200, tutor)).items[0].state, 'answered')
  assert.notEqual((await open()).id, a.id)
  assert.equal(
    db.prepare("SELECT count(*) n FROM audit WHERE action LIKE 'patch_admin_privacy%.answered'").get().n,
    1,
  )
})
