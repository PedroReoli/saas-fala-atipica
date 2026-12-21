const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('salas, capacidade, reserva exclusiva e autorização por instituição', { timeout: 90000 }, async (t) => {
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
  const [owner, manager, pro] = await Promise.all(['manager-1', 'manager-2', 'pro-1'].map(login))
  const path = '/organizations/escola-1/facilities'
  const day = '2027-04-06'
  const resource = { action: 'create', kind: 'room', capacity: 5, unitId: null, name: 'Sala Ipê' }
  const settings = { action: 'settings', version: 0, brand: 'Escola teste', theme: 'violet', managers: true }
  await request(path, manager, resource, 404)
  await request(path, pro, resource, 403)
  await request(path, owner, { ...resource, unitId: 'unknown' }, 404)
  const { id } = await request(path, owner, resource)
  await request(path, owner, resource, 409)
  db.exec("INSERT INTO org_members(org_id,user_id,role) VALUES('escola-1','manager-2','manager')")
  const slot = { action: 'reserve', resourceId: id, day, start: 480, end: 540, seats: 4 }
  await request(path, manager, slot, 403)
  await request(path, owner, settings)
  await request(path, owner, settings, 409)
  await request(path, manager, settings, 403)
  await request(path, manager, resource, 403)
  await request(path, manager, { ...slot, seats: 6 }, 409)
  await request(path, owner, { ...slot, end: 490 }, 409)
  await request(path, owner, { ...slot, day: '2027-04-31' }, 400)
  const results = await Promise.all(
    [owner, manager].map((token) =>
      fetch(base + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify(slot),
      }),
    ),
  )
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  const booking = (await results.find((r) => r.ok).json()).data.id
  await request(path, owner, { ...slot, start: 540, end: 600 })
  const report = await request(path + '?day=' + day, manager)
  assert.equal(report.items[0].minutes, 120)
  assert.equal(report.items[0].seatMinutes, 480)
  assert.equal(report.config.brand, settings.brand)
  assert.equal((await request(path + '/' + id + '/bookings?day=' + day, manager)).items.length, 2)
  const cancel = { action: 'cancel', bookingId: booking }
  await request('/organizations/clinica-2/facilities', manager, cancel, 404)
  await request(path, owner, { ...settings, managers: false, version: 1 })
  await request(path, manager, cancel, 403)
  await request(path, owner, cancel)
  await request(path, owner, slot)
  const permission = {
    action: 'permission',
    managerId: 'manager-2',
    scope: 'unit',
    unitId: 'center',
    revision: 0,
  }
  await request(path, owner, permission, 404)
  db.exec("INSERT INTO org_units VALUES('escola-1','center','Centro',5,1)")
  const other = await request(path, owner, { ...resource, unitId: 'center', name: 'Sala dois' })
  await request(path, manager, permission, 403)
  await request(path, owner, permission)
  await request(path, owner, permission, 409)
  assert.equal(
    (await request(path + '?day=' + day + '&managerId=manager-2', owner)).permission.unitId,
    'center',
  )
  await request(path + '?day=' + day + '&managerId=manager-2', manager, undefined, 403)
  await request(path, manager, { ...slot, start: 650, end: 690 }, 403)
  const allowed = await request(path, manager, { ...slot, resourceId: other.id })
  const outside = await request(path, owner, { ...slot, start: 660, end: 690 })
  await request(path, manager, { action: 'cancel', bookingId: outside.id }, 403)
  await request(path, manager, { action: 'cancel', bookingId: allowed.id })
  const prior = process.env.FALA_REQUIRE_LICENSE
  try {
    process.env.FALA_REQUIRE_LICENSE = '1'
    await request(path, manager, { ...slot, resourceId: other.id }, 403)
  } finally {
    if (prior === undefined) delete process.env.FALA_REQUIRE_LICENSE
    else process.env.FALA_REQUIRE_LICENSE = prior
  }
  db.exec(
    "UPDATE org_members SET revoked_at=CURRENT_TIMESTAMP WHERE org_id='escola-1' AND user_id='manager-2'; UPDATE org_members SET revoked_at=NULL WHERE org_id='escola-1' AND user_id='manager-2'",
  )
  await request(path, manager, { ...slot, resourceId: other.id }, 403)
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM audit').all()), /Sala Ipê|Escola teste/)
})
