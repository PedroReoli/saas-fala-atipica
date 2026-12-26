const { z } = require('zod')
const app = z.enum(['kids','tutors','pro','institution'])
const audience = z.enum(['pro','manager','tutor'])
const topic = z.enum(['maintenance','update','privacy','support'])
const revision = z.int().positive()
const release = z.string().regex(/^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/)
const optional = z.string().nullable()
const count = z.int().nonnegative()
const bulletin = z.strictObject({revision,topic,expires:count})
const actions = [
  z.strictObject({kind:z.literal('target'),client:app,release:release.nullable()}),
  z.strictObject({kind:z.literal('announce'),audience,topic,days:z.int().min(1).max(30)}),
  z.strictObject({kind:z.literal('withdraw'),revision}),
]

// Only the enumerated fields below are retained. Never serialize a control request or OTP.
function capture(db,a) {
  if(a.kind==='target') return db.prepare('SELECT release FROM release_targets WHERE client=?').get(a.client)?.release ?? null
  if(a.kind==='switch') return db.prepare('SELECT 1 FROM license_switches WHERE pro_id=? AND feature=?').get(a.proId,a.feature)?'desativado':'ativo'
  if(a.kind==='retention') return db.prepare('SELECT retention_days days FROM operating_policy').get().days?.toString()??null
  if(['schedule','cancel'].includes(a.kind)){
    const row=db.prepare('SELECT starts_at start,ends_at end FROM operating_policy').get()
    return row.start===null?null:new Date(row.start).toISOString()+' / '+new Date(row.end).toISOString()
  }
  return null
}
function record({db,user,body,fail},before) {
  const a=body.action
  const rev=body.revision+1
  if(a.kind==='target'){
    if(a.release===null) db.prepare('DELETE FROM release_targets WHERE client=?').run(a.client)
    else db.prepare('INSERT INTO release_targets VALUES(?,?) ON CONFLICT(client) DO UPDATE SET release=excluded.release').run(a.client,a.release)
  }
  const target = a.kind==='switch' ? a.proId+' / '+a.feature : a.client??a.audience??a.id??a.revision?.toString()??a.check??null
  const after=a.kind==='announce'?a.topic+' · '+a.days+' d':capture(db,a)
  db.prepare('INSERT INTO policy_changes(revision,actor,operation,target,previous,current) VALUES(?,?,?,?,?,?)')
    .run(rev,user.id,a.kind,target,before,after)
  if(a.kind==='announce') db.prepare('INSERT INTO bulletins(revision,audience,topic,expires) VALUES(?,?,?,?)')
    .run(rev,a.audience,a.topic,Date.now()+a.days*86400000)
  if(a.kind==='withdraw'&&!db.prepare('UPDATE bulletins SET closed=1 WHERE revision=? AND closed=0 AND expires>?').run(a.revision,Date.now()).changes)
    fail(409,'CONFLICT','Aviso já encerrado.')
}
function routes(register) {
  const admin={admin:true,roles:['admin'],tag:'Operação',method:'get'}
  register({...admin,path:'/admin/changes',summary:'Histórico das ações na central',
    description:'Até 25 revisões anteriores ao cursor. Valores anterior e atual para configurações desde a migração 040.',
    query:z.strictObject({before:z.coerce.number().int().positive().optional()}),
    output:z.strictObject({items:z.array(z.strictObject({revision,actor:z.string(),recorded:z.iso.datetime(),operation:z.string(),target:optional,previous:optional,current:optional})).max(25)}),
    sample:{items:[]},handle:({db,query})=>({items:db.prepare('SELECT * FROM policy_changes WHERE revision<? ORDER BY revision DESC LIMIT 25').all(query.before??Number.MAX_SAFE_INTEGER)})})
  register({...admin,path:'/admin/releases',summary:'Versões declaradas e avisos internos',
    description:'Versões por sessão ativa, até 100 combinações, e até 50 avisos vigentes. A meta de versão é informativa.',
    output:z.strictObject({targets:z.array(z.strictObject({client:app,release})),versions:z.array(z.strictObject({client:app.nullable(),release:optional,total:count})),
      notices:z.array(bulletin.extend({audience})),truncated:z.boolean()}),
    sample:{targets:[],versions:[],notices:[],truncated:false},
    handle({db}){
      const now=Date.now()
      const rows=db.prepare(`SELECT client,release,count(*) total FROM session_devices d JOIN auth_sessions s ON s.token_hash=d.session_hash
        WHERE s.expires_at>? GROUP BY client,release ORDER BY total DESC,client,release LIMIT 101`).all(now)
      return {targets:db.prepare('SELECT * FROM release_targets ORDER BY client').all(),versions:rows.slice(0,100),truncated:rows.length>100,
        notices:db.prepare('SELECT revision,audience,topic,expires FROM bulletins WHERE closed=0 AND expires>? ORDER BY revision DESC LIMIT 50').all(now)}
    }})
  const common={path:'/notifications',tag:'Avisos',roles:audience.options}
  register({...common,method:'get',summary:'Ler avisos do meu perfil',description:'Até 30 avisos vigentes, não lidos primeiro. Sem conteúdo clínico.',
    output:z.strictObject({items:z.array(bulletin.extend({read:z.boolean()})).max(30)}),sample:{items:[]},
    handle:({db,user})=>({items:db.prepare(`SELECT b.revision,topic,expires,r.revision IS NOT NULL as seen
      FROM bulletins b LEFT JOIN bulletin_reads r ON r.revision=b.revision AND r.user_id=?
      WHERE b.audience=? AND closed=0 AND expires>? ORDER BY seen,b.revision DESC LIMIT 30`)
      .all(user.id,user.role,Date.now()).map(({seen,...row})=>({...row,read:!!seen}))})})
  register({...common,method:'post',summary:'Confirmar leitura de aviso',description:'Idempotente para o usuário e aviso ativos.',
    body:z.strictObject({revision}),example:{revision:1},output:z.strictObject({read:z.literal(true)}),sample:{read:true},
    handle({db,user,body,fail}){
      if(!db.prepare('SELECT 1 FROM bulletins WHERE revision=? AND audience=? AND closed=0 AND expires>?').get(body.revision,user.role,Date.now()))
        fail(404,'NOT_FOUND','Aviso indisponível.')
      db.prepare('INSERT OR IGNORE INTO bulletin_reads VALUES(?,?)').run(user.id,body.revision)
      return {read:true}
    }})
}
module.exports={actions,capture,record,routes}
