const { z } = require('zod')
const { memberRole, requireLicense } = require('./institution')

const number = z.int().min(0).max(1000000)
const month = z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/)
const revision = z.int().nonnegative()
const kind = z.enum(['capacity', 'attendance'])
const text = z.string().trim().max(180).regex(/^[^\x00-\x1f\x7f]*$/)
const form = z.strictObject({ kind, title: text.min(1).max(80), footer: text, revision })
const plan = z.strictObject({
  unitId: z.string().regex(/^[\w-]{1,128}$/), month, slots: number, scheduled: number, missed: number, revision,
})
const example = { unitId:'sede', month:'2026-12', slots:80, scheduled:70, missed:4, revision:0 }
const page = z.strictObject({
  items: z.array(plan.extend({ name:z.string(), staff:number, capacity:number, minutes:z.int().nonnegative() })).max(50),
  templates:z.array(form).max(2),
})
const select = `SELECT u.id unitId,u.name,u.capacity,$month month,
 (SELECT count(*) FROM unit_staff s WHERE s.org_id=u.org_id AND s.unit_id=u.id) staff,
 COALESCE(p.slots,0) slots,COALESCE(p.scheduled,0) scheduled,COALESCE(p.missed,0) missed,
 COALESCE(p.revision,0) revision,
 COALESCE((SELECT sum(b.end_min-b.start_min) FROM org_resources r JOIN org_bookings b
 ON b.org_id=r.org_id AND b.resource_id=r.id WHERE r.org_id=u.org_id AND r.unit_id=u.id
 AND b.cancelled IS NULL AND b.day >= $month||'-01' AND b.day < date($month||'-01','+1 month')),0) minutes
 FROM org_units u LEFT JOIN unit_plans p ON p.org_id=u.org_id AND p.unit_id=u.id AND p.month=$month
 WHERE u.org_id=$org ORDER BY u.name,u.id LIMIT 50 OFFSET $offset`

module.exports = (register) => {
  const route = { tag:'Instituições', roles:['manager'], path:'/organizations/:orgId/planning' }
  register({ ...route, method:'get', summary:'Comparar capacidade das unidades',
    description:'Gestão. Até 50 unidades por mês civil. Totais operacionais informados pela instituição, sem prontuários.',
    query:z.strictObject({month, offset:z.coerce.number().int().min(0).max(100000).default(0)}),
    output:page, sample:{items:[{...example,name:'Sede',staff:2,capacity:5,minutes:60}],templates:[]},
    handle(ctx) {
      const {db,params:{orgId},query,fail}=ctx
      if(memberRole(ctx)==='pro') fail(403,'FORBIDDEN','Somente gestão.')
      return {items:db.prepare(select).all({$org:orgId,$month:query.month,$offset:query.offset}),
        templates:db.prepare('SELECT kind,title,footer,revision FROM organization_forms WHERE org_id=? ORDER BY kind').all(orgId)}
    } })
  register({ ...route, method:'post', summary:'Salvar plano mensal ou modelo de documento',
    description:'Apenas titular. Revisão zero na criação. Faltas não podem superar horários marcados. Sem nomes de pacientes.',
    body:z.union([plan,form]), example, output:z.strictObject({revision}),sample:{revision:1},
    handle(ctx) {
      const {db,params:{orgId},body:b,fail}=ctx
      if(memberRole(ctx)!=='owner') fail(403,'FORBIDDEN','Apenas a titularidade pode alterar.')
      requireLicense(db,orgId,fail)
      const conflict=()=>fail(409,'CONFLICT','Dados alterados. Atualize a consulta antes de editar.')
      if('kind' in b){
        const prev=db.prepare('SELECT revision FROM organization_forms WHERE org_id=? AND kind=?').get(orgId,b.kind)
        if((prev?.revision??0)!==b.revision) conflict()
        db.prepare(`INSERT INTO organization_forms VALUES(?,?,?,?,?) ON CONFLICT(org_id,kind)
          DO UPDATE SET title=excluded.title,footer=excluded.footer,revision=excluded.revision`)
          .run(orgId,b.kind,b.title,b.footer,b.revision+1)
        ctx.auditAction='template.'+b.kind
      } else {
        if(b.missed>b.scheduled) fail(400,'INVALID_TOTAL','Confira a quantidade de faltas.')
        const prev=db.prepare(`SELECT coalesce(p.revision,0) revision FROM org_units u LEFT JOIN unit_plans p
          ON p.org_id=u.org_id AND p.unit_id=u.id AND p.month=? WHERE u.org_id=? AND u.id=?`).get(b.month,orgId,b.unitId)
        if(!prev) fail(404,'NOT_FOUND','Unidade indisponível.')
        if(prev.revision!==b.revision) conflict()
        db.prepare(`INSERT INTO unit_plans VALUES(?,?,?,?,?,?,?) ON CONFLICT(org_id,unit_id,month)
         DO UPDATE SET slots=excluded.slots,scheduled=excluded.scheduled,missed=excluded.missed,revision=excluded.revision`)
          .run(orgId,b.unitId,b.month,b.slots,b.scheduled,b.missed,b.revision+1)
        ctx.auditAction='monthly'
        ctx.auditResource=b.unitId
      }
      return {revision:b.revision+1}
    } })
}
