const { z } = require('zod')
const { randomBytes, randomUUID, createHash } = require('node:crypto')

const id = z.string().regex(/^[\w-]{1,128}$/)
const person = z.strictObject({ id, name: z.string().min(1).max(120) })
const request = z.strictObject({ requestId: z.uuid(), expiresAt: z.iso.datetime() })
const pending = { requestId: '6b111fba-78dd-4592-88b9-070b14766680', expiresAt: '2027-02-01T02:00:00.000Z' }
const base = { path: '/continuity', roles: ['tutor'] }

// O vínculo civil persiste mesmo quando a participação clínica está bloqueada.
const guardian = `SELECT 1 FROM links l JOIN users u ON u.id=l.user_id
  WHERE l.user_id=? AND l.child_id=? AND u.role='tutor' AND l.revoked_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM blocked_accounts b WHERE b.user_id=u.id)`
const professionals = `SELECT u.id,u.name, p.pro_id IS NOT NULL active
  FROM links l JOIN users u ON u.id=l.user_id LEFT JOIN licensed_pros p ON p.pro_id=u.id
  WHERE l.child_id=? AND l.revoked_at IS NULL AND u.role='pro' ORDER BY u.name,u.id`

function checkGuardian(db, tutor, child, fail) {
  if (!db.prepare(guardian).get(tutor, child)) fail(404, 'NO_LINK', 'Vínculo indisponível.')
}

function routes(register) {
  register({
    ...base, method: 'get', summary: 'Revisar equipe para substituição',
    description: 'Somente o responsável vinculado, inclusive após interrupção. Sem prontuários ou motivos da indisponibilidade.',
    query: z.strictObject({
      limit: z.coerce.number().int().min(1).max(50).default(25),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    }),
    output: z.strictObject({
      items: z.array(person.extend({
        team: z.array(person.extend({ active: z.boolean() })).max(5),
        pending: request.nullable(),
      })),
      limit: z.int(), offset: z.int(),
    }),
    sample: { items: [{ id: 'child-1', name: 'Perfil', team: [], pending }], limit: 25, offset: 0 },
    handle({ db, user, query }) {
      const items = db.prepare(`SELECT c.id,c.name,t.request_id,t.expires
        FROM links l JOIN children c ON c.id=l.child_id LEFT JOIN care_transfers t
        ON t.child_id=c.id AND t.expires>? WHERE l.user_id=? AND l.revoked_at IS NULL
        ORDER BY c.name,c.id LIMIT ? OFFSET ?`).all(Date.now(), user.id, query.limit, query.offset)
      const members = db.prepare(professionals)
      return { ...query, items: items.map(row => ({
        id: row.id, name: row.name,
        team: members.all(row.id).map(member => ({ ...member, active: Boolean(member.active) })),
        pending: row.request_id ? { requestId: row.request_id, expiresAt: new Date(row.expires).toISOString() } : null,
      })) }
    },
  })
  register({
    ...base, method: 'post', summary: 'Autorizar a substituição de profissional',
    description: 'Expira em 24 h. Saída e entrada só acontecem juntas no aceite. Sem profissional anterior, informe outgoing nulo.',
    body: z.strictObject({ childId: id, outgoing: id.nullable(), email: z.email().max(254), consent: z.literal(true) }),
    example: { childId: 'child-1', outgoing: 'pro-1', email: 'novo@example.invalid', consent: true },
    output: request.extend({ code: z.string().length(43) }),
    sample: { ...pending, code: 'a'.repeat(43) },
    handle(ctx) {
      const { db, body: { childId, outgoing, email }, user, fail } = ctx
      checkGuardian(db, user.id, childId, fail)
      const team = db.prepare(professionals).all(childId)
      if (outgoing === null ? team.length : !team.some(m => m.id === outgoing))
        fail(409, 'TEAM_CHANGED', 'Confira a equipe atual.')
      const recipient = db.prepare(`SELECT u.id FROM users u JOIN licensed_pros p ON p.pro_id=u.id
        WHERE u.email=?`).get(email)
      if (!recipient || team.some(m => m.id === recipient.id))
        fail(404, 'NOT_FOUND', 'Confira o profissional de destino.')
      const now = Date.now()
      const expires = now + 86400000
      const code = randomBytes(32).toString('base64url')
      const requestId = randomUUID()
      const digest = createHash('sha256').update(code).digest('hex')
      db.prepare('DELETE FROM care_transfers WHERE child_id=? AND expires<=?').run(childId, now)
      if (!db.prepare(`INSERT INTO care_transfers(child_id,creator,recipient,outgoing,digest,expires,request_id)
          VALUES (?,?,?,?,?,?,?) ON CONFLICT(child_id) DO NOTHING`)
        .run(childId, user.id, recipient.id, outgoing, digest, expires, requestId).changes)
        fail(409, 'PENDING', 'Já existe uma troca pendente.')
      ctx.auditResource = childId
      ctx.auditTarget = recipient.id
      ctx.auditAction = 'authorized'
      return { requestId, code, expiresAt: new Date(expires).toISOString() }
    },
  })
  register({
    ...base, method: 'delete', summary: 'Cancelar autorização de substituição',
    description: 'Qualquer responsável ainda vinculado pode cancelar uma autorização específica antes do aceite.',
    body: z.strictObject({ childId: id, requestId: z.uuid() }),
    example: { childId: 'child-1', requestId: pending.requestId },
    output: z.strictObject({ revoked: z.literal(true) }), sample: { revoked: true },
    handle(ctx) {
      const { db, body, user, fail } = ctx
      checkGuardian(db, user.id, body.childId, fail)
      const row = db.prepare('DELETE FROM care_transfers WHERE child_id=? AND request_id=? RETURNING recipient')
        .get(body.childId, body.requestId)
      if (!row) fail(404, 'NOT_FOUND', 'Autorização indisponível.')
      ctx.auditResource = body.childId
      ctx.auditTarget = row.recipient
      return { revoked: true }
    },
  })
}

// Chamado apenas no aceite de profissional licenciado, dentro da transação IMMEDIATE.
function accept(ctx, hash) {
  const { db, user, fail } = ctx
  const row = db.prepare(`SELECT c.id,c.name,t.outgoing,t.creator FROM care_transfers t
    JOIN children c ON c.id=t.child_id WHERE t.digest=? AND t.recipient=? AND t.expires>?`)
    .get(hash, user.id, Date.now())
  if (!row) return
  checkGuardian(db, row.creator, row.id, fail)
  const team = db.prepare(professionals).all(row.id)
  if (team.some(m => m.id === user.id) || (row.outgoing ? !team.some(m => m.id === row.outgoing) : team.length))
    fail(409, 'TEAM_CHANGED', 'Confira a equipe atual.')
  if (row.outgoing) {
    db.prepare(`UPDATE links SET revoked_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      WHERE child_id=? AND user_id=? AND revoked_at IS NULL`).run(row.id, row.outgoing)
    db.prepare('DELETE FROM invitations WHERE child_id=? AND (creator=? OR recipient=?) AND accepted IS NULL')
      .run(row.id, row.outgoing, row.outgoing)
  }
  ctx.auditAction = 'transfer'
  ctx.auditTarget = row.outgoing
  ctx.refreshSockets = true
  return { id: row.id, name: row.name }
}
module.exports = { routes, accept }
