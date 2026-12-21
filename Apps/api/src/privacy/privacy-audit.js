const { z } = require('zod')
const id = z.int().positive()
const instant = z.iso.datetime()
const tag = 'Privacidade'
const groups = {
  denial: "(action GLOB 'denied.*' OR action LIKE '%.denied')",
  security: "(action GLOB '*authenticator*' OR action GLOB '*settings-pin*' OR action GLOB '*login*' OR action GLOB '*logout*' OR action GLOB 'admin.recovered')",
  support: "action GLOB '*_support*'",
  privacy: "action GLOB '*_privacy*'",
  commercial: "(action GLOB '*license*' OR action GLOB '*sponsorship*' OR action GLOB '*invoice*' OR action GLOB '*billing*' OR action GLOB '*verification*')",
  all: '1',
}
const event = z.strictObject({
  id, at:instant, action:z.string(), requestId:z.string().nullable(), source:z.enum(['admin','account','system']),
})
const timestamp = "strftime('%Y-%m-%dT%H:%M:%fZ',created_at)"
module.exports = function privacyAudit(register) {
  register({
    tag, roles:['manager','tutor','pro'], method:'post', path:'/privacy/logout-others',
    summary:'Encerrar outras sessões da minha conta',
    description:'Mantém apenas a sessão que fez o pedido. Não remove dados armazenados offline.',
    body:z.strictObject({ confirm:z.literal(true) }), example:{confirm:true},
    output:z.strictObject({ revoked:z.int().nonnegative() }), sample:{revoked:1},
    handle(ctx) {
      const revoked = require('../core/identity').revokeOthers(ctx.db, ctx.user.id, ctx.token)
      ctx.refreshSockets = true
      ctx.auditResource = ctx.user.id
      return {revoked}
    },
  })
  register({
    tag, admin:true, roles:['admin'], method:'get', path:'/admin/privacy-audit',
    summary:'Conferir pendências, recusas e eventos correlacionados',
    description:'Indicadores globais e até 25 eventos sem conteúdo, atores identificados ou IDs de pacientes. Paginação pelo último ID.',
    query:z.strictObject({
      group:z.enum(Object.keys(groups)).default('denial'), correlation:z.uuid().optional(),
      before:z.coerce.number().int().positive().optional(),
    }),
    output:z.strictObject({ open:z.int(), reviewing:z.int(), oldest:instant.nullable(), refusals:z.int(), items:z.array(event), next:id.nullable() }),
    sample:{ open:0, reviewing:0, oldest:null, refusals:0, items:[], next:null },
    handle({db,query}) {
      const metrics = db.prepare(`SELECT count(*) FILTER (WHERE state='received') AS open,
        count(*) FILTER (WHERE state='review') AS reviewing,min(created_at) AS oldest
        FROM privacy_requests WHERE state<>'answered'`).get()
      const { refusals } = db.prepare("SELECT count(*) refusals FROM audit WHERE created_at>=datetime('now','-1 day') AND " + groups.denial).get()
      const items = db.prepare(`SELECT id,${timestamp} AS at,action,request_id requestId,
        CASE WHEN admin_id IS NOT NULL THEN 'admin' WHEN actor_id IS NOT NULL THEN 'account' ELSE 'system' END AS source
        FROM audit WHERE id<? AND ${groups[query.group]}` + (query.correlation ? ' AND request_id=?' : '') +
        ' ORDER BY id DESC LIMIT 26').all(query.before ?? Number.MAX_SAFE_INTEGER,...(query.correlation ? [query.correlation] : []))
      return {...metrics, refusals, items:items.slice(0,25), next:items.length>25 ? items[24].id : null}
    },
  })
  register({
    tag, roles:['manager','tutor','pro'], method:'get', path:'/privacy/summary',
    summary:'Conferir dados cadastrais e sessões da própria conta',
    description:'Resumo para conferência. Não inclui prontuários, informações de terceiros ou credenciais.',
    output:z.strictObject({ name:z.string(),email:z.email(),sessions:z.int(),lastLogin:instant.nullable(),pending:z.int() }),
    sample:{name:'Responsável',email:'adult@example.invalid',sessions:1,lastLogin:null,pending:0},
    handle({db,user}) {
      const {sessions} = db.prepare('SELECT count(*) sessions FROM auth_sessions WHERE user_id=? AND expires_at>?').get(user.id,Date.now())
      const {pending} = db.prepare("SELECT count(*) pending FROM privacy_requests WHERE account_id=? AND state<>'answered'").get(user.id)
      const last = db.prepare("SELECT "+timestamp+" lastLogin FROM audit WHERE actor_id=? AND action='login.accepted' ORDER BY id DESC LIMIT 1").get(user.id)
      return {name:user.name,email:user.email,sessions,pending,lastLogin:last?.lastLogin ?? null}
    },
  })
}
