const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { createService } = require('../server')

test('histórico, versões e avisos por perfil', async (t) => {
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
  const pro = await login('pro-1'),
    tutor = await login('tutor-1'),
    peer = await login('pro-2')
  const change = (revision,action,status)=>request('/admin/control',admin,{revision,action},status)
  const target={kind:'target',client:'pro',release:'1.2.3'}
  await request('/admin/releases',pro,undefined,401)
  await change(0,{...target,release:'inválida'},400)
  await change(0,target)
  await change(0,target,409)
  await change(1,{...target,release:'2.0.0'})
  await change(2,{kind:'announce',topic:'privacy',audience:'pro',days:2})
  const latest=await request('/admin/releases',admin)
  assert.equal(latest.targets[0].release,'2.0.0')
  const {items}=await request('/admin/changes?before=3',admin)
  assert.equal(items.length,2)
  assert.equal(items[0].previous,'1.2.3')
  assert.equal(items[0].current,'2.0.0')
  assert.throws(()=>db.exec('DELETE FROM policy_changes'))
  await request('/notifications',await login('kid-1'),undefined,403)
  await request('/notifications',tutor,{revision:3},404)
  assert.equal((await request('/notifications',tutor)).items.length,0)
  for(let i=0;i<2;i++) await request('/notifications',pro,{revision:3})
  assert.equal((await request('/notifications',pro)).items[0].read,true)
  assert.equal((await request('/notifications',peer)).items[0].read,false)
  await change(3,{kind:'withdraw',revision:3})
  assert.equal((await request('/notifications',pro)).items.length,0)
  const feature = {kind:'switch',proId:'pro-1',feature:'studio',enabled:false}
  await change(4,feature)
  await request('/children/child-1/studio',pro,undefined,403)
  await change(5,{...feature,enabled:true})
  await request('/children/child-1/studio',pro)
})

test('migração 040 conserva os bloqueios de licença da revisão anterior', (t) => {
  const { DatabaseSync } = require('node:sqlite')
  const { readdirSync, readFileSync } = require('node:fs')
  const { join } = require('node:path')
  const dir = join(__dirname, '../migrations')
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec('PRAGMA foreign_keys=ON')
  for (const name of readdirSync(dir).filter(name => name.endsWith('.sql') && Number(name.slice(0, 3)) < 40).sort()) {
    db.exec(readFileSync(join(dir, name), 'utf8'))
  }
  db.exec(`
    INSERT INTO users VALUES ('p','p@example.invalid','Teste','pro','disabled');
    INSERT INTO pro_licenses VALUES ('p','pending',NULL,1);
    INSERT INTO license_switches VALUES ('p','reports'),('p','team'),('p','care-plan');
  `)
  db.exec(readFileSync(join(dir, '040-command.sql'), 'utf8'))
  db.exec("INSERT INTO license_switches VALUES ('p','studio')")
  assert.deepEqual(db.prepare('SELECT feature FROM license_switches ORDER BY feature').all().map(row => row.feature),
    ['care-plan', 'reports', 'studio', 'team'])
  assert.throws(() => db.exec("INSERT INTO license_switches VALUES ('p','unknown')"), /CHECK/)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
})
