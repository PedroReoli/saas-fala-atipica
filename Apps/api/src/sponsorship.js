const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const project = z.enum(['accessibility','training','pilot'])
const period = z.string().regex(/^20\d{2}-T[1-4]$/)
const count = z.int().min(0).max(100000)
const metrics = { materials: count, workshops: count }
const id = z.uuid()
const version = z.int().positive()
const delivery = z.strictObject({ id, project, period, ...metrics })
const input = z.strictObject({ email: z.email().max(254), project, period, ...metrics })
const entry = input.extend({ id, version, published: z.boolean() })
const sample = { id:'5089b52f-1100-4d9d-aa14-6505fbf044a3', project:'training', period:'2026-T3', materials:3, workshops:2 }
const example = { email:'manager@example.invalid', project:'training', period:'2026-T3', materials:3, workshops:2 }
const demo = { ...sample, email:example.email, published:true, version:1 }
const tag = 'Patrocínio'
const admin = { tag, admin:true, roles:['admin'] }
const path = '/admin/sponsorships'
const description = 'Entregas trimestrais declaradas pelo Admin. Sem métricas clínicas, participantes ou texto livre.'
const select = 'SELECT r.id,u.email,r.project,r.period,r.materials,r.workshops,r.published,r.version FROM sponsor_reports r JOIN users u ON u.id=r.recipient'
const format = row => ({ ...row, published: Boolean(row.published) })
const get = (db, key) => format(db.prepare(select + ' WHERE r.id=?').get(key))

module.exports = function sponsorship(register) {
  register({
    ...admin, path, method:'get', summary:'Listar boletins dos patrocinadores', description,
    query:z.strictObject({ offset:z.coerce.number().int().min(0).max(100000).default(0) }),
    output:z.strictObject({ items:z.array(entry), total:z.int() }), sample:{ items:[demo],total:1 },
    handle({db,query}) {
      const items = db.prepare(select + ' ORDER BY r.rowid DESC LIMIT 20 OFFSET ?').all(query.offset).map(format)
      return { items, ...db.prepare('SELECT count(*) total FROM sponsor_reports').get() }
    },
  })
  register({
    ...admin, path, method:'post', summary:'Publicar boletim para uma conta de gestão', description,
    body:input, example, output:entry, sample:demo,
    handle(ctx) {
      const {db,body,fail} = ctx
      const manager = db.prepare(`SELECT id FROM users WHERE email=? AND role='manager'
        AND NOT EXISTS (SELECT 1 FROM blocked_accounts b WHERE b.user_id=users.id)`).get(body.email)
      if (!manager) fail(404,'NOT_FOUND','Confira a conta de gestão.')
      const key = randomUUID()
      const result = db.prepare(`INSERT INTO sponsor_reports(id,recipient,project,period,materials,workshops)
        VALUES(?,?,?,?,?,?) ON CONFLICT(recipient,project,period) DO NOTHING`)
        .run(key,manager.id,body.project,body.period,body.materials,body.workshops)
      if (!result.changes) fail(409,'CONFLICT','O boletim do trimestre já existe.')
      ctx.auditTarget = manager.id
      return get(db,key)
    },
  })
  register({
    ...admin, path:path+'/:id', method:'patch', summary:'Atualizar ou retirar boletim', description,
    body:z.strictObject({ action:z.enum(['publish','withdraw']), version, materials:count.optional(), workshops:count.optional() }),
    example:{ action:'withdraw', version:1 }, output:entry, sample:{...demo,published:false,version:2},
    handle(ctx) {
      const {db,params,body,fail} = ctx
      const publish = body.action==='publish'
      if (publish !== (body.materials !== undefined) || publish !== (body.workshops !== undefined))
        fail(400,'INVALID_INPUT','Confira as entregas.')
      const saved = db.prepare(`UPDATE sponsor_reports SET materials=coalesce(?,materials),workshops=coalesce(?,workshops),
        published=?,version=version+1 WHERE id=? AND version=? RETURNING recipient`)
        .get(body.materials ?? null,body.workshops ?? null,Number(publish),params.id,body.version)
      if (!saved) fail(409,'CONFLICT','Atualize a lista de boletins.')
      ctx.auditTarget = saved.recipient
      return get(db,params.id)
    },
  })
  register({
    tag, method:'get', path:'/sponsorships', roles:['manager'], summary:'Ler meus boletins publicados', description,
    query:z.strictObject({ limit:z.coerce.number().int().min(1).max(100).default(20), offset:z.coerce.number().int().min(0).max(100000).default(0) }),
    output:z.strictObject({items:z.array(delivery)}), sample:{items:[sample]},
    handle({db,user,query}) {
      return {items:db.prepare(`SELECT id,project,period,materials,workshops FROM sponsor_reports
        WHERE recipient=? AND published=1 ORDER BY period DESC,id LIMIT ? OFFSET ?`).all(user.id,query.limit,query.offset)}
    },
  })
}
