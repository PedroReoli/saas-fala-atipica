const { z } = require('zod')
const { randomUUID } = require('node:crypto')
const { prepareUser, reserveAttempt } = require('../core/identity')

const otp = z
  .string()
  .regex(/^\d{6}$/)
  .optional()
const email = z.email().max(254)
const name = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^\x00-\x1f\x7f]+$/)
const roles = z.enum(['kid', 'tutor', 'pro', 'manager'])
const account = z.strictObject({ id: z.string(), name, email, role: roles, blocked: z.boolean(),
  authenticator: z.enum(['pending','issued','confirmed']).optional() })
const admin = z.strictObject({ id: z.string(), name: z.string(), email, role: z.literal('admin') })
const login = z.strictObject({ token: z.string(), expiresAt: z.iso.datetime(), user: admin })
const demo = { id: 'admin-demo', name: 'Administrador', email: 'admin@example.invalid', role: 'admin' }
const example = { name: 'Profissional', email: 'pro@example.invalid', role: 'pro' }
const accountDemo = { ...example, id: 'pro-1', blocked: false }
const timestamp = '2027-06-01T00:00:00.000Z'
const count = z.int().nonnegative()
const plan = z.enum(['basic', 'plus', 'enterprise'])
const license = z.strictObject({
  orgId: z.string(),
  name: z.string(),
  plan,
  status: z.enum(['active', 'suspended', 'expired', 'none']),
  monthlyCents: count,
  expiresAt: z.iso.datetime().nullable(),
  version: count,
})
const licenseInput = {
  plan: 'basic',
  status: 'active',
  monthlyCents: 10000,
  expiresAt: timestamp,
  version: 0,
}
const licenseDemo = { ...licenseInput, orgId: 'escola-1', name: 'Escola', version: 1 }
const audit = z.strictObject({
  id: count,
  requestId: z.string().nullable(),
  actorId: z.string().nullable(),
  action: z.string(),
  createdAt: z.iso.datetime(),
})
const pagination = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
})
const accountSql = `SELECT u.id,u.name,u.email,u.role,b.user_id IS NOT NULL blocked, f.last_step
  FROM users u LEFT JOIN blocked_accounts b ON b.user_id=u.id LEFT JOIN workforce_mfa f ON f.user_id=u.id`
const licenseSql = `SELECT o.id orgId,o.name,coalesce(l.plan,'basic') plan,
  CASE WHEN l.org_id IS NULL THEN 'none' WHEN l.expires_at<=? THEN 'expired' ELSE l.status END status,
  coalesce(l.monthly_cents,0) monthlyCents,l.expires_at expiresAt,coalesce(l.version,0) version
  FROM orgs o LEFT JOIN commercial_licenses l ON o.id=l.org_id`
const visible = ({ last_step, ...row }) => ({
  ...row, blocked: Boolean(row.blocked),
  ...(process.env.FALA_MFA_KEY && ['pro', 'manager'].includes(row.role) && {
    authenticator: last_step == null ? 'pending' : last_step < 0 ? 'issued' : 'confirmed',
  }),
})
const now = () => new Date().toISOString()
const missing = (fail) => fail(404, 'NOT_FOUND', 'Registro indisponível.')
const conflict = (fail) => fail(409, 'CONFLICT', 'Registro duplicado ou alterado. Atualize a lista.')

function list(route, path, summary, schema, sample, table, sql, map = (row) => row) {
  route({
    method: 'get',
    path,
    summary,
    query: pagination,
    description: summary + '. Até 100 registros por página. Não inclui conteúdo clínico.',
    output: z.strictObject({ items: z.array(schema), total: count, limit: count, offset: count }),
    sample: { items: [sample], total: 1, limit: 25, offset: 0 },
    handle({ db, query }) {
      const { total } = db.prepare('SELECT count(*) total FROM ' + table).get()
      const items = db
        .prepare(sql + ' LIMIT ? OFFSET ?')
        .all(...(table === 'orgs' ? [now()] : []), query.limit, query.offset)
        .map(map)
      return { items, total, ...query }
    },
  })
}

function adminRoutes(register) {
  const route = (spec) =>
    register({
      ...spec,
      path: '/admin' + spec.path,
      tag: 'Administração',
      roles: spec.roles ?? ['admin'],
      admin: true,
    })
  for (const google of [false, true]) {
    route({
      method: 'post',
      path: google ? '/google' : '/login',
      roles: [],
      summary: google ? 'Entrar com ID token Google' : 'Entrar como administrador local',
      description:
        'Conta administrativa inicializada fora da API. JWT de 15 minutos, revogável. Envie otp de seis dígitos quando o autenticador estiver configurado.',
      body: google
        ? z.strictObject({ otp, idToken: z.string().min(1).max(8192) })
        : z.strictObject({ email, otp, password: z.string().min(1).max(256) }),
      example: google ? { idToken: 'exemplo-invalido' } : { email: demo.email, password: 'exemplo-invalido' },
      output: login,
      sample: { user: demo, token: 'exemplo-invalido', expiresAt: timestamp },
      prepare: (ctx) => (google ? ctx.adminAuth.exchange(ctx) : ctx.adminAuth.password(ctx)),
      handle(ctx) {
        const session = ctx.prepared()
        ctx.user = session.user
        return session
      },
    })
  }
  route({
    method: 'get',
    path: '/me',
    summary: 'Verificar sessão administrativa',
    description: 'Valida assinatura e sessão ativa.',
    output: admin,
    sample: demo,
    handle: (ctx) => ctx.user,
  })
  route({
    method: 'post',
    path: '/logout',
    summary: 'Encerrar sessão administrativa',
    description: 'Invalida o identificador desta sessão.',
    output: z.strictObject({ revoked: z.literal(true) }),
    sample: { revoked: true },
    handle: (ctx) => ctx.adminAuth.logout(ctx),
  })
  list(
    route,
    '/accounts',
    'Consultar contas de produto',
    account,
    accountDemo,
    'users',
    accountSql + ' ORDER BY u.name,u.id',
    visible,
  )
  list(
    route,
    '/licenses',
    'Consultar licenças comerciais',
    license,
    licenseDemo,
    'orgs',
    licenseSql + ' ORDER BY o.name,o.id',
  )
  route({
    method: 'get',
    path: '/audit',
    summary: 'Consultar auditoria recente',
    description:
      'Ordem decrescente. Use o último id recebido como beforeId e offset zero para continuar sem repetir eventos.',
    query: pagination.extend({ beforeId: z.coerce.number().int().positive().optional() }),
    output: z.strictObject({ items: z.array(audit), total: count, limit: count, offset: count }),
    sample: {
      items: [{ id: 1, actorId: null, requestId: null, action: 'login.denied', createdAt: timestamp }],
      total: 1,
      limit: 25,
      offset: 0,
    },
    handle({ db, query: { limit, offset, beforeId } }) {
      const boundary = beforeId ?? Number.MAX_SAFE_INTEGER
      const { total } = db.prepare('SELECT count(*) total FROM audit WHERE id<?').get(boundary)
      const items = db
        .prepare(
          `SELECT id,coalesce(admin_id,actor_id) actorId,action,request_id requestId,
        strftime('%Y-%m-%dT%H:%M:%fZ',created_at) createdAt FROM audit
        WHERE id<? ORDER BY id DESC LIMIT ? OFFSET ?`,
        )
        .all(boundary, limit, offset)
      return { items, total, limit, offset }
    },
  })
  route({
    method: 'post',
    path: '/accounts',
    summary: 'Criar conta de produto',
    description: 'Sem privilégios administrativos ou vínculos automáticos.',
    body: z.strictObject({ email, name, role: roles, password: z.string().min(12).max(256).regex(/\S/) }),
    example: { ...example, password: 'exemplo-invalido' },
    output: account,
    sample: accountDemo,
    prepare: (ctx) => prepareUser({ ...ctx.body, id: randomUUID() }),
    handle({ db, body, prepared, fail }) {
      if (
        db
          .prepare('SELECT 1 FROM users WHERE email=? UNION ALL SELECT 1 FROM admin_accounts WHERE email=?')
          .get(body.email, body.email)
      )
        conflict(fail)
      return visible({ ...prepared(db), blocked: false })
    },
  })
  route({
    method: 'post',
    path: '/accounts/:id/authenticator',
    summary: 'Gerar ou substituir autenticador de profissional ou gestor',
    description: 'Exige um novo código do administrador e identidade conferida. A chave aparece uma vez. Encerra todas as sessões da conta.',
    body: z.strictObject({ otp: otp.unwrap(), verified: z.literal(true) }),
    example: { otp: '000000', verified: true },
    output: z.strictObject({ id: z.string(), secret: z.string().regex(/^[A-Z2-7]{32}$/) }),
    sample: { id: 'pro-1', secret: 'A'.repeat(32) },
    prepare({ db, user, fail }) {
      if (!process.env.FALA_MFA_KEY) fail(503, 'MFA_UNAVAILABLE', 'Autenticador indisponível.')
      if (!reserveAttempt(db, 'step:' + user.id)) fail(429, 'RATE_LIMIT', 'Aguarde um minuto.')
    },
    handle(ctx) {
      const { db, params: { id }, user, body, adminAuth, fail } = ctx
      if (!db.prepare(`SELECT 1 FROM users WHERE id=? AND role IN ('pro','manager')
        AND NOT EXISTS (SELECT 1 FROM blocked_accounts WHERE user_id=users.id)`).get(id)) missing(fail)
      if (!adminAuth.verifyStep(db, user.id, body.otp))
        fail(409, 'FRESH_OTP', 'Use um novo código do administrador.')
      ctx.refreshSockets = true
      ctx.auditAction = db.prepare('SELECT 1 FROM workforce_mfa WHERE user_id=?').get(id) ? 'rotate' : 'issue'
      return require('../core/workforce-mfa').issue(db, id)
    },
  })
  route({
    method: 'patch',
    path: '/accounts/:id',
    summary: 'Bloquear ou desbloquear conta',
    description: 'Bloquear encerra todas as sessões. Desbloquear exige novo login.',
    body: z.strictObject({ blocked: z.boolean() }),
    example: { blocked: true },
    output: account,
    sample: { ...accountDemo, blocked: true },
    handle(ctx) {
      const {
        db,
        params: { id },
        body,
        fail,
      } = ctx
      if (!db.prepare('SELECT 1 FROM users WHERE id=?').get(id)) missing(fail)
      if (!body.blocked && db.prepare('SELECT 1 FROM redactions WHERE user_id=?').get(id))
        fail(409,'REDACTED','Conta desativada permanentemente.')
      if (body.blocked)
        db.prepare('INSERT INTO blocked_accounts(user_id) VALUES (?) ON CONFLICT DO NOTHING').run(id)
      else db.prepare('DELETE FROM blocked_accounts WHERE user_id=?').run(id)
      ctx.auditAction = body.blocked ? 'block' : 'unblock'
      ctx.refreshSockets = true
      return visible(db.prepare(accountSql + ' WHERE u.id=?').get(id))
    },
  })
  route({
    method: 'patch',
    path: '/licenses/:orgId',
    summary: 'Registrar licença institucional',
    description:
      'Valor mensal em centavos de real. Use versão zero para criar. Sem cobrança. Pode condicionar a abertura de grupos e convites pela organização.',
    body: z.strictObject({
      plan,
      status: z.enum(['active', 'suspended']),
      monthlyCents: count.max(100000000),
      expiresAt: z.iso.datetime(),
      version: count,
    }),
    example: licenseInput,
    output: license,
    sample: licenseDemo,
    handle({ db, body, params: { orgId }, fail }) {
      if (!db.prepare('SELECT 1 FROM orgs WHERE id=?').get(orgId)) missing(fail)
      const values = [
        body.plan,
        body.status,
        body.monthlyCents,
        new Date(body.expiresAt).toISOString(),
        orgId,
      ]
      const updated =
        body.version === 0
          ? db
              .prepare(
                `INSERT INTO commercial_licenses(plan,status,monthly_cents,expires_at,org_id,version)
            VALUES(?,?,?,?,?,1) ON CONFLICT DO NOTHING`,
              )
              .run(...values)
          : db
              .prepare(
                `UPDATE commercial_licenses SET plan=?,status=?,monthly_cents=?,expires_at=?,version=version+1
            WHERE org_id=? AND version=?`,
              )
              .run(...values, body.version)
      if (!updated.changes) conflict(fail)
      return db.prepare(licenseSql + ' WHERE o.id=?').get(now(), orgId)
    },
  })
  route({
    method: 'get',
    path: '/dashboard',
    summary: 'Consultar totais administrativos',
    description: 'Contas de produto e licenças. Soma somente licenças ativas ainda vigentes, em centavos.',
    output: z.strictObject({
      accounts: count,
      blocked: count,
      organizations: count,
      activeLicenses: count,
      expiredLicenses: count,
      monthlyCents: count,
    }),
    sample: {
      accounts: 1,
      blocked: 0,
      organizations: 1,
      activeLicenses: 1,
      expiredLicenses: 0,
      monthlyCents: 10000,
    },
    handle({ db }) {
      return db
        .prepare(
          `SELECT (SELECT count(*) FROM users) accounts,
        (SELECT count(*) FROM blocked_accounts) blocked,count(*) organizations,
        count(*) FILTER (WHERE status='active') activeLicenses,count(*) FILTER (WHERE status='expired') expiredLicenses,
        coalesce(sum(monthlyCents) FILTER (WHERE status='active'),0) monthlyCents FROM (${licenseSql})`,
        )
        .get(now())
    },
  })
}
module.exports = adminRoutes
