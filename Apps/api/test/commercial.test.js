const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { openDatabase } = require('../src/core/db')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { createService } = require('../server')
const { seed } = require('../src/seed')

async function setup(t) {
  const db = openDatabase(':memory:')
  const password = randomUUID()
  const { server, io } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  await seed(db, password)
  const email = 'operador@example.invalid'
  await bootstrapAdmin(db, { email, password })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  async function call(path, token, status, body, method = body ? 'POST' : 'GET') {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/' + path, {
      method,
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    })
    assert.equal(res.status, status, method + ' ' + path)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const json = await res.json()
    return res.ok ? json.data : json
  }
  const account = async (name) =>
    (await call('login', null, 200, { email: name + '@example.invalid', password })).token
  const admin = (await call('admin/login', null, 200, { email, password })).token
  return { call, account, admin, db }
}
test('funil exclusivo do admin, histórico, receita e custos em centavos', { timeout: 120000 }, async (t) => {
  const { call, account, admin, db } = await setup(t)
  const pro = await account('pro-1')
  const path = 'admin/commercial'
  const id = randomUUID()
  const nextDate = '2027-01-01'
  const lead = { id, version: 0, segment: 'pro', email: 'vendas@example.invalid', nextDate }
  await call(path, null, 401, lead)
  await call(path, pro, 401, lead)
  await call(path, admin, 400, { ...lead, notes: 'privado' })
  await call(path, admin, 200, lead)
  await call(path, admin, 409, { ...lead, id: randomUUID() })
  const offer = { id, version: 1, amount: 2010, stage: 'proposal', reason: null, nextDate }
  await call(path, admin, 409, { ...offer, stage: 'contract' })
  await call(path, admin, 200, offer)
  await call(path, admin, 409, offer)
  await call(path, admin, 200, { ...offer, stage: 'contract', version: 2 })
  await call(path, admin, 409, { ...offer, stage: 'renewal', version: 3 })
  await call(path, admin, 200, { ...offer, stage: 'renewal', version: 3, nextDate: '2027-05-02' })
  await call(path, admin, 400, { ...offer, stage: 'closed', version: 4 })
  await call(path, admin, 200, { ...offer, stage: 'closed', version: 4, reason: 'price' })
  assert.equal((await call(path + '?stage=proposal', admin, 200)).total, 0)
  assert.equal((await call(path + '?stage=closed', admin, 200)).total, 1)
  assert.deepEqual(
    (await call(path + '/' + id + '/history', admin, 200)).items.map((i) => i.version),
    [5, 4, 3, 2, 1],
  )
  const costs = path + '/costs'
  const cost = { id: randomUUID(), category: 'hosting', paidOn: nextDate, amount: 310 }
  await call(costs, admin, 400, { ...cost, amount: 0.5 })
  await call(costs, admin, 200, cost)
  await call(costs, admin, 200, cost)
  await call(costs, admin, 409, { ...cost, amount: 311 })
  assert.equal((await call(costs + '?month=2027-01', admin, 200)).expenses, 310)
  assert.equal((await call(costs + '?month=2026-12', admin, 200)).expenses, 0)
  await call(costs, admin, 200, { id: cost.id, void: true })
  assert.equal((await call(costs + '?month=2027-01', admin, 200)).expenses, 0)
  await call(costs, admin, 409, { id: cost.id, void: true })
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM audit').all()), /vendas@example/)
})
