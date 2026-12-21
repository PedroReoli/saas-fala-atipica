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
  t.after(async () => { await io.close(); db.close() })
  await seed(db, password)
  const email = 'operador@example.invalid'
  await bootstrapAdmin(db, { email, password })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  async function call(path, token, status, body, method = body ? 'POST' : 'GET') {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/' + path, {
      method, body: JSON.stringify(body),
      headers: { 'Content-Type':'application/json', ...(token ? { Authorization:'Bearer '+token } : {}) },
    })
    assert.equal(res.status,status,method+' '+path)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const json = await res.json()
    return res.ok ? json.data : json
  }
  const account = async name => (await call('login',null,200,{email:name+'@example.invalid',password})).token
  const admin = (await call('admin/login',null,200,{email,password})).token
  return {call,account,admin,db}
}

test('suporte sem mensagens livres, isolado por profissional e auditado', {timeout:120000}, async t => {
  const {call,account,admin,db} = await setup(t)
  const pro = await account('pro-1')
  const other = await account('pro-2')
  const tutor = await account('tutor-1')
  const path = 'pro/support'
  const queue = 'admin/support'
  const body = {category:'access',requestId:randomUUID()}
  await t.test('nega sem credencial, outro papel, token de app no Admin e campos extras', async () => {
    await call(path,null,401)
    await call(path,tutor,403,body)
    await call(queue,pro,401)
    await call(path+'?proId=pro-1',other,400)
    await call(path,pro,400,{...body,text:'privado'})
    await call(path,pro,400,{...body,category:'diagnosis'})
    await call(queue+'?status=unknown',admin,400)
    assert.equal((await call(queue,admin,200)).total,0)
  })
  const [saved,again] = await Promise.all([call(path,pro,200,body),call(path,pro,200,body)])
  const update = (action,version,status) => call(queue+'/'+saved.id,admin,status,{action,version},'PATCH')
  await t.test('abertura idempotente e visibilidade restrita', async () => {
    assert.deepEqual(saved,again)
    assert.equal(saved.email,undefined)
    await call(path,pro,409,{...body,category:'training'})
    await call(path,pro,409,{...body,requestId:randomUUID()})
    assert.equal((await call(path,other,200)).total,0)
    assert.equal((await call(path,pro,200)).total,1)
    assert.equal((await call(queue,admin,200)).items[0].email,'pro-1@example.invalid')
    assert.equal((await call(queue+'?offset=20',admin,200)).items.length,0)
  })
  await t.test('versão, transições, terminalidade e rollback da auditoria', async () => {
    await update('resolved',1,409)
    assert.equal((await update('review',1,200)).version,2)
    await update('review',1,409)
    await update('closed',1,409)
    db.exec("CREATE TRIGGER fail_support BEFORE INSERT ON audit WHEN NEW.action LIKE 'patch_admin_support%' BEGIN SELECT RAISE(ABORT,'synthetic'); END")
    await update('closed',2,500)
    assert.equal((await call(path,pro,200)).items[0].status,'review')
    db.exec('DROP TRIGGER fail_support')
    await update('resolved',2,200)
    await update('closed',3,409)
    assert.equal((await call(path,pro,200,body)).status,'resolved')
    const log = db.prepare("SELECT * FROM audit WHERE resource_id=? AND action LIKE 'patch_admin_support%'").all(saved.id)
    assert.equal(log.length,2)
    assert.ok(log.every(row => row.target_id === 'pro-1' && row.admin_id && row.request_id))
    assert.ok(!JSON.stringify(log).includes('@example.invalid'))
    const next = await call(path,pro,200,{...body,requestId:randomUUID()})
    assert.notEqual(next.id,saved.id)
  })
})
