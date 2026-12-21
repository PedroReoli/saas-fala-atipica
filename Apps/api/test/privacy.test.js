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
  const confirmed = {confirm:true}
  await call('privacy/record',401,null,confirmed)
  await call('privacy/record',403,kid,confirmed)
  await call('privacy/record',400,tutor,{...confirmed,accountId:'pro'})
  await call('privacy/record',400,tutor,{confirm:false})
  const record = await call('privacy/record',200,tutor,confirmed)
  assert.equal(record.email,'tutor@example.invalid')
  assert.equal(record.requests[0].id,a.id)
  assert.equal(record.logins.length,1)
  assert.deepEqual((await call('privacy/record',200,pro,confirmed)).requests,[])
  assert.doesNotMatch(JSON.stringify(record), /password|token|hash|accountId|child|secret/i)
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE actor_id='tutor' AND action='post_privacy_record'").get().n,1)
  await call('admin/operations',401,tutor)
  assert.ok((await call('admin/operations',200,token)).count>0)
  const security = await call('admin/privacy-audit?group=security',200,token)
  assert.ok(security.items.some(row => row.action === 'login.accepted'))
  assert.ok(security.items.every(row => !row.action.includes('privacy')))
  await call('admin/privacy-audit?group=security',401,tutor)
  assert.deepEqual((await call('admin/privacy-audit?group=support',200,token)).items,[])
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
