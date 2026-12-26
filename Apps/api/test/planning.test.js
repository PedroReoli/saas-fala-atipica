const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('planejamento isolado, totais e documentos versionados', { timeout: 90000 }, async (t) => {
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
  const path = '/organizations/escola-1/planning'
  const read = path+'?month=2026-12'
  const unit = await request('/organizations/escola-1/units',owner,{name:'Centro',capacity:8})
  const entry={unitId:unit.id,month:'2026-12',slots:20,scheduled:14,missed:2,revision:0}
  await request(read,null,undefined,401)
  await request(read,pro,undefined,403)
  await request(read,manager,undefined,404)
  await request(path,owner,{...entry,missed:20},400)
  await request(path,owner,{...entry,unitId:'unknown'},404)
  db.exec("INSERT INTO org_members(org_id,user_id,role) VALUES('escola-1','manager-2','manager')")
  await request(path,manager,entry,403)
  await request(path,owner,entry)
  await request(path,owner,entry,409)
  const form={kind:'attendance',title:'Meu relatório',footer:'Teste',revision:0}
  await request(path,owner,form)
  await request(path,owner,form,409)
  const result=await request(read,manager)
  assert.equal(result.items[0].scheduled,14)
  assert.equal(result.templates[0].title,form.title)
  assert.equal((await request(path+'?month=2026-11',owner)).items[0].revision,0)
  await request('/organizations/clinica-2/planning',manager,entry,404)
})
