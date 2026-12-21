const { randomUUID } = require('node:crypto')
const { z } = require('zod')
const { memberRole, requireLicense } = require('./institution')

const path = '/organizations/:orgId/facilities'
const id = z.string().regex(/^[\w-]{1,128}$/)
const day = z.iso.date()
const name = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^\x00-\x1f\x7f]+$/)
const authorization = {
  scope: z.enum(['default', 'read', 'org', 'unit']),
  unitId: id.nullable(),
  revision: z.int().nonnegative(),
}
const defaultPolicy = { scope: 'default', unitId: null, revision: 0 }
const capacity = z.int().min(1).max(10000)
const profile = {
  brand: name,
  theme: z.enum(['blue', 'green', 'violet']),
  managers: z.boolean(),
  version: z.int().nonnegative(),
}
const room = { name, capacity, kind: z.enum(['room', 'equipment']), unitId: id.nullable() }
const slot = { day, start: z.int().min(0).max(1425), end: z.int().min(15).max(1440), seats: capacity }
const settings = z.strictObject(profile)
const config = { brand: 'Escola Horizonte', theme: 'blue', managers: false, version: 0 }
const sample = { name: 'Sala 1', kind: 'room', capacity: 8, unitId: null }
const conflict = (fail) => fail(409, 'CONFLICT', 'Confira horário, capacidade, cadastro e versão.')
const missing = (fail) => fail(404, 'NOT_FOUND', 'Recurso indisponível.')
const forbidden = (fail) => fail(403, 'FORBIDDEN', 'Ação indisponível para esta conta.')

function read(db, orgId) {
  const row = db
    .prepare(
      `SELECT coalesce(c.brand,o.name) brand,coalesce(c.theme,'blue') theme,coalesce(c.version,0) version,c.managers
 FROM orgs o LEFT JOIN org_facility_config c ON o.id=c.org_id WHERE o.id=?`,
    )
    .get(orgId)
  return { ...row, managers: Boolean(row.managers) }
}
function policy(db, orgId, managerId, fail) {
  const member = db
    .prepare(
      `SELECT 1 FROM org_members m WHERE m.org_id=? AND m.user_id=?
 AND m.role='manager' AND m.revoked_at IS NULL AND NOT EXISTS (SELECT 1 FROM blocked_accounts b WHERE b.user_id=m.user_id)`,
    )
    .get(orgId, managerId)
  if (!member) missing(fail)
  return (
    db
      .prepare('SELECT scope,unit_id unitId,revision FROM reservation_access WHERE org_id=? AND manager_id=?')
      .get(orgId, managerId) ?? defaultPolicy
  )
}
function checkScope(ctx, role, config) {
  if (role === 'owner') return
  const {
    db,
    params: { orgId },
    body,
    user,
    fail,
  } = ctx
  if (!['reserve', 'cancel'].includes(body.action)) forbidden(fail)
  const access = policy(db, orgId, user.id, fail)
  if (access.scope === 'read' || (access.scope === 'default' && !config.managers)) forbidden(fail)
  if (access.scope === 'unit') {
    const row =
      body.action === 'cancel'
        ? db
            .prepare(
              'SELECT r.unit_id FROM org_bookings b JOIN org_resources r ON b.org_id=r.org_id AND b.resource_id=r.id WHERE b.org_id=? AND b.id=?',
            )
            .get(orgId, body.bookingId)
        : db.prepare('SELECT unit_id FROM org_resources WHERE org_id=? AND id=?').get(orgId, body.resourceId)
    if (!row || row.unit_id !== access.unitId) forbidden(fail)
  }
  requireLicense(db, orgId, fail)
}
module.exports = (register) => {
  const route = (spec) =>
    register({
      ...spec,
      roles: ['manager'],
      tag: 'Instituições',
      handle(ctx) {
        const role = memberRole(ctx)
        if (role === 'pro') forbidden(ctx.fail)
        return spec.handle(ctx, role)
      },
    })
  route({
    path,
    method: 'get',
    summary: 'Consultar recursos e ocupação por dia',
    description:
      'Gestão da instituição. Totais reservados no dia civil da unidade. Até 50 recursos por página.',
    query: z.strictObject({
      day,
      managerId: id.optional(),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    }),
    output: z.strictObject({
      permission: z.strictObject(authorization).nullable(),
      config: settings.extend({ brand: z.string().min(1).max(120) }),
      items: z
        .array(
          z.strictObject({
            ...room,
            id,
            count: z.int().nonnegative(),
            minutes: z.int().nonnegative(),
            seatMinutes: z.int().nonnegative(),
          }),
        )
        .max(50),
      more: z.boolean(),
    }),
    sample: { config, permission: null, items: [], more: false },
    handle({ db, params: { orgId }, query, user, fail }, role) {
      if (query.managerId && role !== 'owner') forbidden(fail)
      const target = query.managerId ?? (role === 'manager' ? user.id : null)
      const permission = target ? policy(db, orgId, target, fail) : null
      const items = db
        .prepare(
          `SELECT r.id,r.kind,r.name,r.capacity,r.unit_id unitId,count(b.id) count,
 coalesce(sum(b.end_min-b.start_min),0) minutes,coalesce(sum((b.end_min-b.start_min)*b.seats),0) seatMinutes
 FROM org_resources r LEFT JOIN org_bookings b ON r.org_id=b.org_id AND r.id=b.resource_id AND b.day=? AND b.cancelled IS NULL
 WHERE r.org_id=? GROUP BY r.id ORDER BY r.name,r.id LIMIT 51 OFFSET ?`,
        )
        .all(query.day, orgId, query.offset)
      return { permission, config: read(db, orgId), items: items.slice(0, 50), more: items.length > 50 }
    },
  })
  route({
    method: 'get',
    path: path + '/:resourceId/bookings',
    summary: 'Consultar a agenda de um recurso',
    description:
      'Minutos a partir de meia-noite local. Reservas de pelo menos quinze minutos, sem sobreposição.',
    query: z.strictObject({ day }),
    output: z.strictObject({ items: z.array(z.strictObject({ ...slot, id })).max(96) }),
    sample: { items: [] },
    handle({ db, params: { orgId, resourceId }, query, fail }) {
      if (!db.prepare('SELECT 1 FROM org_resources WHERE org_id=? AND id=?').get(orgId, resourceId))
        missing(fail)
      return {
        items: db
          .prepare(
            'SELECT id,day,start_min start,end_min end,seats FROM org_bookings WHERE org_id=? AND resource_id=? AND day=? AND cancelled IS NULL ORDER BY start_min',
          )
          .all(orgId, resourceId, query.day),
      }
    },
  })
  route({
    method: 'post',
    path,
    summary: 'Configurar recursos, agendar ou cancelar',
    description:
      'Só a titularidade configura marca, acesso e recursos. Coordenação precisa de autorização para gerenciar reservas. Horários em minutos locais, uso exclusivo por intervalo.',
    body: z.discriminatedUnion('action', [
      z.strictObject({ action: z.literal('permission'), managerId: id, ...authorization }),
      z.strictObject({ action: z.literal('settings'), ...profile }),
      z.strictObject({ action: z.literal('create'), ...room }),
      z.strictObject({ action: z.literal('reserve'), resourceId: id, ...slot }),
      z.strictObject({ action: z.literal('cancel'), bookingId: id }),
    ]),
    example: { action: 'create', ...sample },
    output: z.strictObject({ id }),
    sample: { id: 'recurso-1' },
    handle(ctx, role) {
      const {
        db,
        params: { orgId },
        user,
        body,
        fail,
      } = ctx
      const current = read(db, orgId)
      checkScope(ctx, role, current)
      if (body.action === 'permission') {
        const previous = policy(db, orgId, body.managerId, fail)
        if (previous.revision !== body.revision || (body.scope === 'unit') !== (body.unitId !== null))
          conflict(fail)
        if (
          body.unitId &&
          !db.prepare('SELECT 1 FROM org_units WHERE org_id=? AND id=?').get(orgId, body.unitId)
        )
          missing(fail)
        if (body.scope !== 'read') requireLicense(db, orgId, fail)
        db.prepare(
          `INSERT INTO reservation_access VALUES(?,?,?,?,?) ON CONFLICT(org_id,manager_id)
         DO UPDATE SET scope=excluded.scope,unit_id=excluded.unit_id,revision=excluded.revision`,
        ).run(orgId, body.managerId, body.scope, body.unitId, body.revision + 1)
        ctx.auditAction = 'permission.' + body.scope
        ctx.auditTarget = body.managerId
        ctx.auditResource = body.unitId ?? orgId
        return { id: body.managerId }
      }
      ctx.auditAction = body.action
      if (body.action === 'settings') {
        if (body.version !== current.version) conflict(fail)
        if (body.managers && !current.managers) requireLicense(db, orgId, fail)
        db.prepare(
          `INSERT INTO org_facility_config VALUES(?,?,?,?,?) ON CONFLICT(org_id) DO UPDATE SET brand=excluded.brand,
 theme=excluded.theme,managers=excluded.managers,version=excluded.version`,
        ).run(orgId, body.brand, body.theme, +body.managers, current.version + 1)
        return { id: orgId }
      }
      if (body.action === 'cancel') {
        if (
          !db
            .prepare(
              'UPDATE org_bookings SET cancelled=CURRENT_TIMESTAMP WHERE org_id=? AND id=? AND cancelled IS NULL',
            )
            .run(orgId, body.bookingId).changes
        )
          missing(fail)
        ctx.auditResource = body.bookingId
        return { id: body.bookingId }
      }
      requireLicense(db, orgId, fail)
      const key = randomUUID()
      ctx.auditResource = key
      if (body.action === 'create') {
        if (
          body.unitId &&
          !db.prepare('SELECT 1 FROM org_units WHERE org_id=? AND id=?').get(orgId, body.unitId)
        )
          missing(fail)
        if (
          !db
            .prepare('INSERT OR IGNORE INTO org_resources VALUES(?,?,?,?,?,?)')
            .run(orgId, key, body.unitId, body.name, body.kind, body.capacity).changes
        )
          conflict(fail)
      } else {
        const resource = db
          .prepare('SELECT capacity FROM org_resources WHERE org_id=? AND id=?')
          .get(orgId, body.resourceId)
        if (!resource) missing(fail)
        if (
          body.seats > resource.capacity ||
          body.end - body.start < 15 ||
          db
            .prepare(
              `SELECT 1 FROM org_bookings WHERE org_id=? AND resource_id=? AND day=? AND cancelled IS NULL AND start_min<? AND end_min>? LIMIT 1`,
            )
            .get(orgId, body.resourceId, body.day, body.end, body.start)
        )
          conflict(fail)
        db.prepare(
          'INSERT INTO org_bookings(org_id,id,resource_id,author,day,start_min,end_min,seats) VALUES(?,?,?,?,?,?,?,?)',
        ).run(orgId, key, body.resourceId, user.id, body.day, body.start, body.end, body.seats)
      }
      return { id: key }
    },
  })
}
