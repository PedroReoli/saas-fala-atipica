const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { io } = require('socket.io-client')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('contrato, isolamento, repetição e entrega após commit', { timeout: 60000 }, async (t) => {
  const db = openDatabase(':memory:')
  const password = randomUUID()
  await seed(db, password)
  const service = createService(db)
  const { server, routes } = service
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const sockets = []
  t.after(async () => {
    for (const socket of sockets) socket.close()
    await service.io.close()
    db.close()
  })
  async function api(path, token, body, status = 200, method = body ? 'POST' : 'GET', headers = {}) {
    const response = await fetch(origin + '/api/v1' + path, {
      method,
      headers: {
        ...(token ? { authorization: 'Bearer ' + token } : {}),
        'content-type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
    })
    const value = await response.json()
    assert.equal(response.status, status, path + ' ' + (value.error?.code ?? ''))
    if (status !== 200) {
      assert.equal(value.requestId, response.headers.get('x-request-id'))
      assert.ok(value.error.message)
      assert.equal(value.data, undefined)
    }
    return value.data
  }
  const contract = await (await fetch(origin + '/api/docs.json')).json()
  assert.equal(contract.openapi, '3.1.0')
  assert.equal(Object.values(contract.paths).flatMap(Object.keys).length, routes.length)
  for (const r of routes) {
    const path = '/api/v1' + r.path.replace(/:(\w+)/g, '{$1}')
    const op = contract.paths[path][r.method]
    assert.equal(op.operationId, r.id)
    assert.ok(op.summary && op.description && op.tags.length)
    r.output.parse(op.responses[200].content['application/json'].example.data)
    if (r.body) r.body.parse(op.requestBody.content['application/json'].example)
    if (r.roles.length)
      await api(r.path.replace(/:\w+/g, 'dummy'), null, undefined, 401, r.method.toUpperCase())
  }
  assert.equal((await fetch(origin + '/api/pro/patients')).status, 404)
  const login = async (id) => (await api('/login', null, { email: id + '@example.invalid', password })).token
  const kid = await login('kid-1'),
    tutor = await login('tutor-1'),
    other = await login('tutor-2'),
    pro = await login('pro-1')
  const path = '/children/child-1/attempts'
  const attempt = routes.find((r) => r.path.endsWith('/attempts') && r.method === 'post').example
  await api(path, other, undefined, 404)
  await api(path, pro, attempt, 403)
  await api(path, tutor, undefined, 403, 'GET', { origin: 'https://untrusted.invalid' })
  await api(path, kid, { ...attempt, userId: 'kid-2' }, 400)
  await api(path, kid, { ...attempt, category: 'a'.repeat(33000) }, 413)
  await api(path, kid, { ...attempt, correct: 0, wrong: 0 }, 400)
  assert.equal((await api(path, tutor)).average, null)
  function socket(token) {
    const client = io(origin, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    })
    sockets.push(client)
    return client
  }
  const unauth = socket('wrong')
  await once(unauth, 'connect_error')
  const family = socket(tutor),
    neighbor = socket(other)
  await Promise.all([once(family, 'connect'), once(neighbor, 'connect')])
  const received = [],
    crossed = []
  family.on('activity.changed', (msg) => received.push(msg))
  neighbor.on('activity.changed', (msg) => crossed.push(msg))
  const first = once(family, 'activity.changed')
  const pair = await Promise.all([api(path, kid, attempt), api(path, kid, attempt)])
  assert.deepEqual(pair[0], pair[1])
  await first
  assert.equal(pair[0].score, 75)
  await api(path, kid, { ...attempt, correct: 4 }, 409)
  for (const token of [tutor, kid, pro]) assert.deepEqual((await api(path, token)).items, [pair[0]])
  assert.deepEqual(received, [{ childId: 'child-1', version: 1 }])
  db.exec(
    "CREATE TRIGGER reject_write BEFORE INSERT ON audit WHEN NEW.action LIKE '%attempts' BEGIN SELECT RAISE(ABORT,'injected rollback'); END",
  )
  await api(path, kid, { ...attempt, requestId: randomUUID() }, 500)
  db.exec('DROP TRIGGER reject_write')
  assert.equal((await api(path, tutor)).total, 1)
  await api('/children/child-1/links/tutor-1', tutor, undefined, 200, 'DELETE')
  await api(path, tutor, undefined, 404)
  await api(path, kid, { ...attempt, requestId: randomUUID(), correct: 0 })
  await new Promise((resolve) => setTimeout(resolve, 80))
  assert.equal(received.length, 1)
  assert.equal(crossed.length, 0)
  const { code } = await api('/children/child-1/invitations', pro, {
    email: 'tutor-1@example.invalid',
    role: 'tutor',
  })
  await api('/invitations/accept', other, { code }, 404)
  await api('/invitations/accept', tutor, { code })
  await api('/invitations/accept', tutor, { code }, 404)
  assert.equal((await api(path, tutor)).total, 2)
  const end = once(family, 'disconnect')
  await api('/logout', tutor, undefined, 200, 'POST')
  await end
  await api('/me', tutor, undefined, 401)
})
