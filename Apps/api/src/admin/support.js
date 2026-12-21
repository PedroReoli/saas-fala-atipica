const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const tag = 'Atendimento profissional'
const pro = { tag, path:'/pro/support', roles:['pro'] }
const admin = { tag, path:'/admin/support', admin:true, roles:['admin'] }
const category = z.enum(['license','statement','access','training','technical'])
const status = z.enum(['received','review','resolved','closed'])
const version = z.int().min(1).max(3)
const entry = z.strictObject({
  id:z.uuid(), category, status, version, createdAt:z.iso.datetime(), updatedAt:z.iso.datetime(),
})
const operator = entry.extend({ email:z.email() })
const sample = {
  id:'5089b52f-1100-4d9d-aa14-6505fbf044a3', category:'training', status:'received', version:1,
  createdAt:'2026-12-21T10:00:00.000Z', updatedAt:'2026-12-21T10:00:00.000Z',
}
const demo = { ...sample, email:'pro@example.invalid' }
const fields = 's.id,s.category,s.status,s.version,s.created_at createdAt,s.updated_at updatedAt'
const mine = 'SELECT ' + fields + ' FROM support_cases s'
const queue = 'SELECT ' + fields + ',u.email FROM support_cases s JOIN users u ON u.id=s.pro_id'
const offset = z.coerce.number().int().min(0).max(100000).default(0)
const page = row => z.strictObject({ items:z.array(row).max(20), total:z.int().nonnegative() })

module.exports = function support(register) {
  register({
    ...pro, method:'get', summary:'Consultar meus protocolos',
    description:'Até 20 protocolos por página em ordem de abertura decrescente, inclusive sem licença ativa.',
    query:z.strictObject({ offset }), output:page(entry), sample:{items:[sample],total:1},
    handle({db,user,query}) {
      const items = db.prepare(mine + ' WHERE s.pro_id=? ORDER BY s.created_at DESC,s.id DESC LIMIT 20 OFFSET ?')
        .all(user.id,query.offset)
      return {items,...db.prepare('SELECT count(*) total FROM support_cases WHERE pro_id=?').get(user.id)}
    },
  })
  register({
    ...pro, method:'post', summary:'Solicitar atendimento por assunto',
    description:'Sem texto livre. Um protocolo aberto por assunto e profissional. Repetir requestId devolve o mesmo protocolo.',
    body:z.strictObject({category,requestId:z.uuid()}), output:entry,
    example:{category:'training',requestId:'dc3e52ed-f07c-438a-85db-570a18470ea4'}, sample,
    handle(ctx) {
      const {db,user,body,fail} = ctx
      const previous = db.prepare(mine + ' WHERE s.pro_id=? AND s.request_id=?').get(user.id,body.requestId)
      if (previous) {
        if (previous.category !== body.category) fail(409,'CONFLICT','O identificador já foi usado para outro assunto.')
        ctx.auditAction = 'replay'
        return previous
      }
      const now = new Date().toISOString()
      const id = randomUUID()
      const saved = db.prepare(`INSERT INTO support_cases(id,pro_id,request_id,category,status,version,created_at,updated_at)
        VALUES(?,?,?,?,'received',1,?,?) ON CONFLICT DO NOTHING`)
        .run(id,user.id,body.requestId,body.category,now,now)
      if (!saved.changes) fail(409,'CONFLICT','Já existe atendimento em aberto. Consulte seus protocolos.')
      ctx.auditAction = 'received'
      return db.prepare(mine + ' WHERE s.id=?').get(id)
    },
  })
  register({
    ...admin, method:'get', summary:'Consultar fila de suporte por situação',
    description:'Até 20 solicitações por página. As mais antigas aparecem primeiro.',
    query:z.strictObject({offset,status:status.default('received')}), output:page(operator),
    sample:{items:[demo],total:1},
    handle({db,query}) {
      const items = db.prepare(queue + ' WHERE s.status=? ORDER BY s.created_at,s.id LIMIT 20 OFFSET ?')
        .all(query.status,query.offset)
      return {items,...db.prepare('SELECT count(*) total FROM support_cases WHERE status=?').get(query.status)}
    },
  })
  register({
    ...admin, method:'patch', path:admin.path+'/:id', summary:'Atualizar protocolo de suporte',
    description:'Recebido passa a em análise. Em análise passa a resolvido ou encerrado sem solução. Decisões finais são imutáveis.',
    body:z.strictObject({action:z.enum(['review','resolved','closed']),version}),
    example:{action:'review',version:1}, output:operator, sample:{...demo,status:'review',version:2},
    handle(ctx) {
      const {db,params,body,fail} = ctx
      const from = body.action === 'review' ? 'received' : 'review'
      const saved = db.prepare(`UPDATE support_cases SET status=?,version=version+1,updated_at=?
        WHERE id=? AND version=? AND status=? RETURNING pro_id`)
        .get(body.action,new Date().toISOString(),params.id,body.version,from)
      if (!saved) fail(409,'CONFLICT','Confira a situação e a versão do protocolo.')
      ctx.auditTarget = saved.pro_id
      return db.prepare(queue + ' WHERE s.id=?').get(params.id)
    },
  })
}
