const { z } = require('zod')
const path = '/admin/devices'
const id = z.string().regex(/^[0-9a-f]{32}$/)
const version = z.int().positive()
const app = z.enum(['kids', 'tutors', 'pro', 'institution'])
const release = z
  .string()
  .max(24)
  .regex(/^\d+\.\d+\.\d+$/)
const device = z.strictObject({
  id,
  version,
  account: z.string(),
  role: z.enum(['kid', 'tutor', 'manager', 'pro']),
  client: app.nullable(),
  release: release.nullable(),
  created: z.iso.datetime(),
  expires: z.iso.datetime(),
  trustedUntil: z.iso.datetime().nullable(),
})
const iso = (ms) => new Date(ms).toISOString()
const active =
  ' FROM session_devices d JOIN auth_sessions s ON s.token_hash=d.session_hash JOIN users u ON u.id=s.user_id WHERE s.expires_at>?'
function routes(register) {
  const route = (spec) => register({ ...spec, path, roles: ['admin'], admin: true, tag: 'Administração' })
  route({
    method: 'get',
    summary: 'Consultar acessos e versões declaradas',
    description:
      'Somente sessões ativas dos aplicativos. Até 25 por página. Um acesso não identifica fisicamente o aparelho.',
    query: z.strictObject({ offset: z.coerce.number().int().min(0).max(100000).default(0) }),
    output: z.strictObject({ items: z.array(device).max(25), total: z.int().nonnegative() }),
    sample: { items: [], total: 0 },
    handle({ db, query }) {
      const now = Date.now()
      const total = db.prepare('SELECT count(*) total' + active).get(now).total
      const items = db
        .prepare(
          `SELECT d.id,d.version,u.id account,u.role,d.client,d.release,s.created_at created,s.expires_at expires,d.trusted_until trustedUntil${active} ORDER BY s.created_at DESC,d.id LIMIT 25 OFFSET ?`,
        )
        .all(now, query.offset)
      return {
        total,
        items: items.map((row) => ({
          ...row,
          created: iso(row.created),
          expires: iso(row.expires),
          trustedUntil: row.trustedUntil > now ? iso(row.trustedUntil) : null,
        })),
      }
    },
  })
  const example = { id: '1'.repeat(32) }
  route({
    method: 'post',
    summary: 'Marcar, desmarcar ou encerrar uma sessão de aplicativo',
    description:
      'Reconhecimento administrativo por até uma hora, limitado à sessão. Não altera a autenticação. Versão defasada retorna 409.',
    body: z.strictObject({ id, action: z.enum(['recognize', 'forget', 'revoke']), version }),
    example: { ...example, version: 1, action: 'recognize' },
    sample: example,
    output: z.strictObject({ id }),
    handle(ctx) {
      const { db, body, fail } = ctx
      const now = Date.now()
      const row = db
        .prepare('SELECT d.session_hash,d.version,s.expires_at,s.user_id' + active + ' AND d.id=?')
        .get(now, body.id)
      if (!row) fail(404, 'NOT_FOUND', 'Sessão indisponível.')
      if (row.version !== body.version) fail(409, 'CONFLICT', 'Atualize os acessos.')
      ctx.auditAction = body.action
      ctx.auditTarget = row.user_id
      if (body.action === 'revoke') {
        db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(row.session_hash)
        ctx.refreshSockets = true
      } else
        db.prepare('UPDATE session_devices SET trusted_until=?,version=version+1 WHERE id=?').run(
          body.action === 'recognize' ? Math.min(now + 3600000, row.expires_at) : null,
          body.id,
        )
      return { id: body.id }
    },
  })
}
module.exports = { routes, metadata: z.strictObject({ app, release }) }
