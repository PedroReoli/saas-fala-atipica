const { z } = require('zod')

const plans = require('./pro-plans')
const version = z.int().nonnegative()
const timestamp = z.iso.datetime()
const verification = z.enum(['registry','education'])
const monthlyCents = z.int().min(0).max(999999999)
const license = z.strictObject({
  proId: z.string(),
  name: z.string(),
  email: z.email(),
  version,
  verification: verification.nullable(),
  monthlyCents: monthlyCents.nullable(),
  checkedAt: timestamp.nullable(),
  overdueCents: z.int().nonnegative(),
  status: z.enum(['none', 'pending', 'active', 'expired', 'suspended']),
  expiresAt: timestamp.nullable(),
})
const sample = {
  proId: 'pro-1', name: 'Profissional', email: 'pro-1@example.invalid',
  verification: null, monthlyCents: null, checkedAt: null, overdueCents: 0,
  status: 'pending', version: 1, expiresAt: null,
}
const approval = { verification: 'registry', monthlyCents: 12000, status: 'active', version: 1, expiresAt: '2028-01-01T00:00:00.000Z' }
const selectSql = (adminList) => `SELECT u.id proId,u.name,u.email,coalesce(l.version,0) version,l.expires_at expiresAt,
  t.monthly_cents monthlyCents,t.verification,t.checked_at checkedAt,
  coalesce((SELECT sum(v.monthly_cents) FROM pro_invoices i JOIN pro_terms v USING(pro_id,version)
    WHERE i.pro_id=u.id AND i.state='open' AND i.due<date('now')),0) overdueCents,
  CASE WHEN l.expires_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now') THEN 'expired'
  ELSE coalesce(l.status,'none') END status${adminList ? plans.fields : ''}
  FROM users u LEFT JOIN pro_licenses l ON l.pro_id=u.id LEFT JOIN pro_terms t ON t.pro_id=l.pro_id AND t.version=l.version
  ${adminList ? 'LEFT JOIN pro_plans p ON p.pro_id=l.pro_id AND p.version=l.version' : ''} WHERE u.role='pro'`
const current = (db, id) => db.prepare(selectSql(false) + ' AND u.id=?').get(id)
const pro = { path: '/pro/license', roles: ['pro'], output: license, sample, tag: 'Acesso' }
const admin = { roles: ['admin'], admin: true, tag: 'Administração' }

function requireLicense(db, id, fail) {
  if (!db.prepare('SELECT 1 FROM licensed_pros WHERE pro_id=?').get(id))
    fail(403, 'LICENSE_REQUIRED', 'Solicite a aprovação da licença profissional.')
}

function routes(register) {
  require('./pro-commerce').routes(register)
  register({
    ...pro, method: 'get', summary: 'Consultar licença profissional',
    description: 'Somente o titular. A expiração é calculada no servidor.',
    handle: ({ db, user }) => current(db, user.id),
  })
  register({
    ...pro, method: 'post', summary: 'Solicitar licença profissional',
    description: 'Abre um pedido para conta sem licença ou expirada. Reenvio retorna a situação atual.',
    handle(ctx) {
      const { db, user } = ctx
      ctx.auditResource = user.id
      if (['none', 'expired'].includes(current(db, user.id).status)) {
        db.prepare(`INSERT INTO pro_licenses(pro_id,status,version) VALUES (?,'pending',1)
          ON CONFLICT(pro_id) DO UPDATE SET status='pending',expires_at=NULL,version=version+1`).run(user.id)
      }
      return current(db, user.id)
    },
  })
  register({
    ...admin, method: 'get', path: '/admin/pro-licenses', summary: 'Consultar solicitações profissionais',
    description: 'Pendentes primeiro, depois por nome e identificador. Até 100 registros.',
    query: z.strictObject({
      limit: z.coerce.number().int().min(1).max(100).default(25),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    }),
    output: z.strictObject({ items: z.array(license.extend({ plan: plans.plan.nullable(), linkedChildren: version })), total: version, limit: version, offset: version }),
    sample: { items: [{ ...sample, plan: null, linkedChildren: 0 }], total: 1, limit: 25, offset: 0 },
    handle({ db, query }) {
      const items = db.prepare(selectSql(true) + ` AND l.pro_id IS NOT NULL
        ORDER BY l.status='pending' DESC,u.name,u.id LIMIT ? OFFSET ?`).all(query.limit, query.offset)
      return { items: items.map(plans.withPlan), ...query, ...db.prepare('SELECT count(*) total FROM pro_licenses').get() }
    },
  })
  register({
    ...admin, method: 'put', path: '/admin/pro-licenses/:proId', summary: 'Decidir sobre licença profissional',
    description: 'Exige pedido anterior. Ativação exige conferência manual, mensalidade e data futura, suspensão exige data nula. monthlyCents é o preço antes do desconto. O retorno indica o valor líquido. Teste exige preço zero. Envie plan nulo para retirar o limite. Versão divergente retorna 409.',
    body: z.union([
      z.strictObject({ status: z.literal('active'), version, expiresAt: timestamp, verification, monthlyCents, plan: plans.plan.nullable().optional() }),
      z.strictObject({ status: z.literal('suspended'), version, expiresAt: z.null() }),
    ]),
    example: approval, output: license, sample: { ...sample, ...approval, checkedAt: '2027-01-01T00:00:00.000Z', version: 2 },
    handle(ctx) {
      const { db, params: { proId }, body, fail } = ctx
      const active = body.status === 'active'
      if (active ? !(Date.parse(body.expiresAt) > Date.now()) : body.expiresAt !== null)
        fail(400, 'INVALID_INPUT', 'Confira a validade da licença.')
      const expires = active ? new Date(body.expiresAt).toISOString() : null
      const row = current(db, proId)
      if (!row || !row.version) fail(404, 'NOT_FOUND', 'Solicitação indisponível.')
      if (row.version !== body.version) fail(409, 'CONFLICT', 'Atualize a lista antes de decidir.')
      db.prepare('UPDATE pro_licenses SET status=?,expires_at=?,version=version+1 WHERE pro_id=?')
        .run(body.status, expires, proId)
      if (active) {
        if ((body.plan?.kind === 'trial' && body.monthlyCents !== 0) || (body.plan?.discountCents ?? 0) > body.monthlyCents)
          fail(400, 'INVALID_INPUT', 'Confira o preço do plano e o desconto.')
        db.prepare(`INSERT INTO pro_terms(pro_id,version,verification,reviewer,monthly_cents,expires_at)
          VALUES (?,?,?,?,?,?)`).run(proId, row.version+1, body.verification, ctx.user.id, body.monthlyCents - (body.plan?.discountCents ?? 0), expires)
        plans.savePlan(ctx, proId)
      }
      ctx.auditAction = body.plan?.kind ?? body.status
      ctx.auditResource = proId
      ctx.refreshSockets = true
      return current(db, proId)
    },
  })
}
module.exports = { routes, requireLicense }
