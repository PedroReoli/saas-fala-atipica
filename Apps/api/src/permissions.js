const { z } = require('zod')
const item = z.strictObject({
  id: z.uuid(),
  child: z.string(),
  first: z.string(),
  second: z.string(),
  version: z.string().nullable(),
  notice: z.string().nullable(),
  opened: z.string(),
  closed: z.string().nullable(),
})
const base = `FROM team_channels c JOIN children k ON k.id=c.child_id
 JOIN users a ON a.id=c.first_id JOIN users b ON b.id=c.second_id
 LEFT JOIN team_notices n ON n.version=c.terms_version
 JOIN links l ON l.child_id=c.child_id AND l.user_id=c.tutor_id AND l.revoked_at IS NULL
 WHERE c.tutor_id=?`
module.exports = (register) => {
  const common = { tag: 'Privacidade', roles: ['tutor'] }
  register({
    ...common,
    method: 'get',
    path: '/permissions',
    summary: 'Consultar autorizações concedidas',
    description:
      'Histórico das próprias autorizações de conversa enquanto o responsável permanece vinculado. Ordena as abertas primeiro.',
    query: z.strictObject({ offset: z.coerce.number().int().min(0).max(100000).default(0) }),
    output: z.strictObject({ items: z.array(item).max(20) }),
    sample: { items: [] },
    handle({ db, user, query }) {
      return {
        items: db
          .prepare(
            `SELECT c.id,k.name child,a.name first,b.name second,n.version,n.notice,
    c.granted_at opened,c.closed_at closed ` +
              base +
              ' ORDER BY c.closed_at IS NULL DESC,c.granted_at DESC,c.id LIMIT 20 OFFSET ?',
          )
          .all(user.id, query.offset),
      }
    },
  })
  register({
    ...common,
    method: 'delete',
    path: '/permissions/:id',
    summary: 'Encerrar autorização concedida',
    description: 'Permite revogar a própria autorização ainda aberta. Não apaga mensagens.',
    output: z.strictObject({ closed: z.literal(true) }),
    sample: { closed: true },
    handle(ctx) {
      const { db, params, user, fail } = ctx
      if (!db.prepare('SELECT 1 ' + base + ' AND c.id=?').get(user.id, params.id))
        fail(404, 'NOT_FOUND', 'Autorização indisponível.')
      db.prepare(
        'UPDATE team_channels SET closed_at=CURRENT_TIMESTAMP,closed_by=? WHERE id=? AND closed_at IS NULL',
      ).run(user.id, params.id)
      ctx.auditResource = params.id
      return { closed: true }
    },
  })
}
