const { randomUUID } = require('node:crypto')
const { statfsSync, readFileSync } = require('node:fs')
const { z } = require('zod')
const { reserveAttempt } = require('./core/identity')

const { queue } = require('./core/inspection')
const count = z.int().nonnegative()
const feature = z.enum(['team', 'reports', 'care-plan'])
const category = z.enum(['privacy', 'availability', 'access', 'backup', 'integrity'])
const severity = z.enum(['warning', 'critical'])
const id = z.string().regex(/^[\w-]{1,128}$/)
const date = z.iso.datetime()
const settings = z.strictObject({
  revision: count,
  startsAt: count.nullable(),
  endsAt: count.nullable(),
  retentionDays: count.nullable(),
})
const control = z.strictObject({
  policy: settings,
  apiVersion: z.string(),
  schema: count,
  cpuMs: count,
  rss: count,
  freeBytes: count.nullable(),
  uptime: count,
  backupAt: date.nullable(),
  sessions: count,
  admins: count,
  eligible: count,
  open: count,
  requiresOtp: z.boolean(),
  incidents: z
    .array(
      z.strictObject({
        id: z.uuid(),
        category,
        severity,
        openedAt: date,
        closedAt: date.nullable(),
        correlation: z.uuid().nullable(),
      }),
    )
    .max(30),
  disabled: z.array(z.strictObject({ proId: id, feature })).max(50),
  jobs: z
    .array(
      z.strictObject({
        kind: z.enum(['database', 'audit']),
        id: z.uuid(),
        state: z.enum(['queued', 'running', 'passed', 'failed']),
        at: date,
        count: count.nullable(),
      }),
    )
    .max(10),
  failures: z
    .array(z.strictObject({ requestId: z.uuid(), at: date, status: count, operation: z.string() }))
    .max(20),
})
function maintenance(db, now = Date.now()) {
  return !!db.prepare('SELECT 1 FROM operating_policy WHERE starts_at<=? AND ends_at>?').get(now, now)
}
function allowed(db, user, path, fail) {
  if (
    path === '/logout' ||
    path === '/privacy' ||
    path.startsWith('/permissions') ||
    path.endsWith('/links/:userId')
  )
    return
  if (maintenance(db)) fail(503, 'MAINTENANCE', 'Manutenção em andamento. Tente novamente mais tarde.')
  if (user?.role !== 'pro') return
  const key = path.split('/').find((segment) => feature.options.includes(segment))
  if (key && db.prepare('SELECT 1 FROM license_switches WHERE pro_id=? AND feature=?').get(user.id, key))
    fail(403, 'DISABLED', 'Recurso indisponível nesta licença.')
}
function latestBackup() {
  if (process.env.FALA_BACKUP_STATUS !== '1') return null
  try {
    const at = readFileSync('/signals/state/verified', 'utf8')
    return date.safeParse(at).success && Date.parse(at) <= Date.now() ? at : null
  } catch (error) {
    if (error.code !== 'ENOENT')
      console.warn(JSON.stringify({ operation: 'backup.status', result: 'unavailable' }))
    return null
  }
}
const eligible = `FROM team_messages m JOIN team_channels c ON c.id=m.channel_id JOIN operating_policy p ON p.id=1
WHERE p.retention_days IS NOT NULL AND datetime(c.closed_at)<datetime('now','-'||p.retention_days||' days')`
function freeBytes(db) {
  const filename = db.location()
  if (!filename) return null
  try {
    const disk = statfsSync(filename)
    return disk.bavail * disk.bsize
  } catch {
    console.warn(JSON.stringify({ operation: 'database.storage', result: 'unavailable' }))
    return null
  }
}
function snapshot({ db, metrics }) {
  const now = Date.now()
  const cpu = process.cpuUsage()
  const total = (query, ...args) => db.prepare('SELECT count(*) n ' + query).get(...args).n
  return {
    policy: db
      .prepare(
        'SELECT revision,starts_at startsAt,ends_at endsAt,retention_days retentionDays FROM operating_policy',
      )
      .get(),
    apiVersion: require('../package.json').version,
    schema: db.prepare('SELECT max(version) n FROM schema_migrations').get().n,
    cpuMs: Math.floor((cpu.system + cpu.user) / 1000),
    rss: process.memoryUsage().rss,
    uptime: Math.floor(process.uptime()),
    freeBytes: freeBytes(db),
    backupAt: latestBackup(),
    sessions: total('FROM auth_sessions WHERE expires_at>?', now),
    admins: total('FROM admin_sessions WHERE expires_at>?', Math.floor(now / 1000)),
    requiresOtp: requiresOtp(),
    eligible: total(eligible),
    open: total('FROM incidents WHERE closed_at IS NULL'),
    incidents: db
      .prepare(
        `SELECT id,category,severity,opened_at openedAt,closed_at closedAt,correlation FROM incidents
   ORDER BY closed_at IS NULL DESC,opened_at DESC,id DESC LIMIT 30`,
      )
      .all(),
    disabled: db
      .prepare('SELECT pro_id proId,feature FROM license_switches ORDER BY pro_id,feature LIMIT 50')
      .all(),
    jobs: queue(db).history(),
    failures: metrics.failures(),
  }
}
const requiresOtp = () => Boolean(process.env.FALA_ADMIN_TOTP_SECRET) || process.env.NODE_ENV === 'production'
const revision = count
const action = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('schedule'), start: date, end: date }),
  z.strictObject({ kind: z.literal('inspect'), check: z.enum(['database', 'audit']) }),
  z.strictObject({ kind: z.literal('redact'), requestId: z.uuid(), userId: id, confirmed: z.literal(true) }),
  z.strictObject({ kind: z.literal('cancel') }),
  z.strictObject({ kind: z.literal('retention'), days: z.int().min(1).max(36500).nullable() }),
  z.strictObject({ kind: z.literal('purge'), expected: z.int().positive(), confirmed: z.literal(true) }),
  z.strictObject({ kind: z.literal('incident'), category, severity, correlation: z.uuid().nullable() }),
  z.strictObject({ kind: z.literal('resolve'), id: z.uuid() }),
  z.strictObject({ kind: z.literal('switch'), feature, proId: id, enabled: z.boolean() }),
  z.strictObject({ kind: z.literal('revoke'), userId: id }),
])
function change(ctx) {
  const { db, fail, user, adminAuth, body } = ctx
  const a = body.action
  const conflict = () => fail(409, 'CONFLICT', 'A situação mudou. Atualize o painel.')
  if (requiresOtp() && !adminAuth.verifyStep(db, user.id, body.otp))
    fail(409, 'FRESH_OTP', 'Use um novo código do administrador.')
  if (
    !db.prepare('UPDATE operating_policy SET revision=revision+1 WHERE revision=?').run(body.revision).changes
  )
    conflict()
  ctx.auditAction = a.kind
  switch (a.kind) {
    case 'schedule': {
      const start = Date.parse(a.start),
        end = Date.parse(a.end)
      if (start >= end || end <= Date.now() || end - start > 86400000)
        fail(400, 'WINDOW', 'Informe um intervalo de até 24 horas com término futuro.')
      db.prepare('UPDATE operating_policy SET starts_at=?,ends_at=?').run(start, end)
      ctx.refreshSockets = true
      break
    }
    case 'redact':
      require('./core/redact')(ctx)
      break
    case 'inspect':
      ctx.auditAction = 'inspect.' + a.check
      if (!queue(db).add(a.check, ctx.requestId)) conflict()
      break
    case 'cancel':
      db.exec('UPDATE operating_policy SET starts_at=NULL,ends_at=NULL')
      break
    case 'retention':
      db.prepare('UPDATE operating_policy SET retention_days=?').run(a.days)
      break
    case 'purge': {
      const n = db.prepare('SELECT count(*) n ' + eligible).get().n
      if (n !== a.expected) conflict()
      db.prepare(
        'DELETE FROM team_messages WHERE seq IN (SELECT m.seq ' + eligible + ' ORDER BY m.seq LIMIT 500)',
      ).run()
      ctx.auditResource = String(Math.min(n, 500))
      break
    }
    case 'incident':
      ctx.auditResource = randomUUID()
      db.prepare('INSERT INTO incidents(id,category,severity,correlation) VALUES(?,?,?,?)').run(
        ctx.auditResource,
        a.category,
        a.severity,
        a.correlation,
      )
      break
    case 'resolve':
      if (
        !db
          .prepare(
            "UPDATE incidents SET closed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND closed_at IS NULL",
          )
          .run(a.id).changes
      )
        conflict()
      ctx.auditResource = a.id
      break
    case 'switch':
      if (!db.prepare('SELECT 1 FROM pro_licenses WHERE pro_id=?').get(a.proId))
        fail(404, 'NOT_FOUND', 'Licença indisponível.')
      ctx.auditTarget = a.proId
      ctx.auditAction = a.feature + (a.enabled ? '.enable' : '.disable')
      if (a.enabled)
        db.prepare('DELETE FROM license_switches WHERE pro_id=? AND feature=?').run(a.proId, a.feature)
      else db.prepare('INSERT OR IGNORE INTO license_switches VALUES (?,?)').run(a.proId, a.feature)
      break
    case 'revoke':
      if (!db.prepare('DELETE FROM auth_sessions WHERE user_id=?').run(a.userId).changes) conflict()
      ctx.auditTarget = a.userId
      ctx.refreshSockets = true
  }
  return snapshot(ctx)
}
module.exports = function (register) {
  const common = {
    tag: 'Operação',
    path: '/admin/control',
    admin: true,
    roles: ['admin'],
    output: control,
    sample: {
      policy: { revision: 0, startsAt: null, endsAt: null, retentionDays: null },
      apiVersion: '2.0.0',
      schema: 28,
      cpuMs: 1,
      rss: 1,
      freeBytes: null,
      uptime: 1,
      backupAt: null,
      sessions: 0,
      admins: 0,
      eligible: 0,
      open: 0,
      requiresOtp: true,
      incidents: [],
      disabled: [],
      jobs: [],
      failures: [],
    },
  }
  register({
    ...common,
    method: 'get',
    summary: 'Ver saúde e políticas do serviço',
    description:
      'Processo atual, sessões, 20 falhas recentes, primeiras 50 restrições e 30 incidentes priorizando abertos.',
    handle: snapshot,
  })
  register({
    ...common,
    method: 'post',
    summary: 'Alterar a política operacional',
    description:
      'Exige revisão atual e código novo com MFA. A limpeza remove até 500 mensagens fechadas após conferência da quantidade.',
    body: z.strictObject({
      revision,
      otp: z
        .string()
        .regex(/^\d{6}$/)
        .optional(),
      action,
    }),
    example: {
      revision: 0,
      action: { kind: 'incident', category: 'backup', severity: 'warning', correlation: null },
    },
    prepare({ db, user, fail }) {
      if (requiresOtp() && !reserveAttempt(db, 'step:' + user.id)) fail(429, 'LIMIT', 'Aguarde um minuto.')
    },
    handle: change,
  })
}
module.exports.allowed = allowed
module.exports.maintenance = maintenance
