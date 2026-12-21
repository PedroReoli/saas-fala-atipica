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

test('patrocínio e privacidade em banco isolado', { timeout:120000 }, async t => {
  const {call,account,admin,db} = await setup(t)
  const manager = await account('manager-1')
  const other = await account('manager-2')
  const tutor = await account('tutor-1')
  const kid = await account('kid-1')
  const path = 'admin/sponsorships'
  const body = { email:'manager-1@example.invalid', project:'training', period:'2026-T4', materials:20, workshops:3 }
  let saved
  await t.test('nega escrita de gestor, contato inválido, dados pessoais e métricas fora do limite', async () => {
    await call(path,null,401,body)
    await call(path,manager,401,body)
    await call(path,admin,404,{ ...body, email:'tutor-1@example.invalid' })
    for (const field of [{materials:-1},{workshops:1.2},{materials:100001},{period:'2026-T5'},{childId:'child-1'},{notes:'privado'}])
      await call(path,admin,400,{...body,...field})
    assert.equal((await call(path,admin,200)).total,0)
  })
  await t.test('publicação única e isolada mesmo com duas requisições simultâneas', async () => {
    saved = await call(path,admin,200,body)
    await Promise.all([call(path,admin,409,body),call(path,admin,409,body)])
    assert.equal((await call(path,admin,200)).total,1)
    for (const user of [tutor,kid]) await call('sponsorships',user,403)
    await call('sponsorships?recipient=manager-1',other,400)
    assert.deepEqual((await call('sponsorships',other,200)).items,[])
    const [item] = (await call('sponsorships',manager,200)).items
    assert.deepEqual(item,{id:saved.id,project:'training',period:'2026-T4',materials:20,workshops:3})
  })
  await t.test('retirada, versão obsoleta, republicação e rollback se a auditoria falhar', async () => {
    const edit = (status,data) => call(path+'/'+saved.id,admin,status,data,'PATCH')
    await edit(400,{action:'publish',version:1})
    await edit(200,{action:'withdraw',version:1})
    assert.equal((await call('sponsorships',manager,200)).items.length,0)
    const metrics = {action:'publish',materials:23,workshops:4,version:2}
    await edit(409,{...metrics,version:1})
    db.exec("CREATE TRIGGER failure BEFORE INSERT ON audit WHEN NEW.action LIKE 'patch_admin_sponsorships%' BEGIN SELECT RAISE(ABORT,'simulado'); END")
    await edit(500,metrics)
    assert.equal((await call('sponsorships',manager,200)).items.length,0)
    db.exec('DROP TRIGGER failure')
    assert.equal((await edit(200,metrics)).version,3)
    assert.equal((await call('sponsorships',manager,200)).items[0].materials,23)
  })
  await t.test('titular confere o próprio cadastro e encerra outras sessões sem afetar terceiros', async () => {
    const prior = await account('tutor-1')
    await call('privacy/summary',kid,403)
    await call('privacy/summary?accountId=manager-1',tutor,400)
    await call('privacy',tutor,200,{kind:'correct'})
    const info = await call('privacy/summary',tutor,200)
    assert.equal(info.sessions,2)
    assert.equal(info.pending,1)
    assert.equal(info.email,'tutor-1@example.invalid')
    assert.ok(Date.parse(info.lastLogin))
    await call('privacy/logout-others',tutor,400,{ confirm:false })
    await call('privacy/logout-others',tutor,400,{ confirm:true, id:'manager-1' })
    assert.equal((await call('privacy/logout-others',tutor,200,{confirm:true})).revoked,1)
    await call('privacy/summary',prior,401)
    assert.equal((await call('privacy/summary',manager,200)).sessions,1)
    assert.equal((await call('privacy/logout-others',tutor,200,{confirm:true})).revoked,0)
  })
  await t.test('trilha filtrada por correlação, projeção mínima, cursor e recusa de não administrador', async () => {
    const audit = 'admin/privacy-audit'
    await call(audit,tutor,401)
    await call(audit+'?group=other',admin,400)
    const denial = await call('sponsorships',tutor,403)
    const report = await call(audit+'?correlation='+denial.requestId,admin,200)
    assert.equal(report.open,1)
    assert.ok(report.refusals>0)
    assert.ok(report.oldest)
    assert.equal(report.items.length,1)
    assert.equal(report.items[0].action,'denied.403.get_sponsorships')
    assert.deepEqual(Object.keys(report.items[0]).sort(),['action','at','id','requestId','source'])
    const receipt = await call(audit+'?group=commercial',admin,200)
    assert.ok(receipt.items.some(x=>x.action.endsWith('.withdraw')))
    const first = await call(audit+'?group=all',admin,200)
    assert.equal(first.items.length,25)
    const next = await call(audit+'?group=all&before='+first.next,admin,200)
    assert.ok(next.items.length && next.items.every(x=>x.id<first.next))
    const log = JSON.stringify(db.prepare('SELECT * FROM audit').all())
    for (const value of [admin,tutor,body.email,'privado']) assert.ok(!log.includes(value))
  })
})
