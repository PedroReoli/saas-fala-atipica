const { randomUUID } = require('node:crypto')
const { z } = require('zod')
const kind = z.enum(['access', 'correct', 'remove', 'revoke'])
const state = z.enum(['received', 'review', 'answered'])
const fields = 'id,account_id AS accountId,kind,state,created_at AS createdAt,updated_at AS updatedAt'
const item = z.strictObject({
  id: z.uuid(),
  accountId: z.string(),
  kind,
  state,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
const date = '2026-12-20T00:00:00.000Z'
const sample = {
  id: '42e838d1-37e2-47f9-b54a-c63add21e234',
  accountId: 'tutor-1',
  kind: 'access',
  state: 'received',
  createdAt: date,
  updatedAt: date,
}
const roles = ['manager', 'pro', 'tutor']
const tag = 'Privacidade'
const description =
  'Apenas protocolo de atendimento da conta. Sem texto livre, entrega de dados ou exclusão automática.'
module.exports = function privacy(register) {
  for (const admin of [false, true]) {
    register({
      tag,
      method: 'get',
      admin,
      path: admin ? '/admin/privacy' : '/privacy',
      roles: admin ? ['admin'] : roles,
      summary: admin ? 'Consultar a fila de privacidade' : 'Acompanhar solicitações da própria conta',
      description,
      query: z.strictObject({
        limit: z.coerce.number().int().min(1).max(100).default(25),
        offset: z.coerce.number().int().min(0).max(100000).default(0),
      }),
      output: z.strictObject({ items: z.array(item), total: z.int(), limit: z.int(), offset: z.int() }),
      sample: { items: [sample], total: 1, limit: 25, offset: 0 },
      handle({ user, db, query }) {
        const from = ' FROM privacy_requests' + (admin ? '' : ' WHERE account_id=?')
        const args = admin ? [] : [user.id]
        const { total } = db.prepare('SELECT count(*) total' + from).get(...args)
        const items = db
          .prepare('SELECT ' + fields + from + ' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?')
          .all(...args, query.limit, query.offset)
        return { ...query, total, items }
      },
    })
  }
  register({
    tag,
    method: 'post',
    path: '/privacy',
    roles,
    summary: 'Abrir pedido sobre a própria conta',
    description,
    body: z.strictObject({ kind }),
    example: { kind: 'access' },
    output: item,
    sample,
    handle({ db, user, body }) {
      const pending = db
        .prepare(
          'SELECT ' + fields + " FROM privacy_requests WHERE account_id=? AND kind=? AND state<>'answered'",
        )
        .get(user.id, body.kind)
      return (
        pending ??
        db
          .prepare('INSERT INTO privacy_requests(id,account_id,kind) VALUES(?,?,?) RETURNING ' + fields)
          .get(randomUUID(), user.id, body.kind)
      )
    },
  })
  register({
    tag,
    method: 'patch',
    path: '/admin/privacy/:id',
    roles: ['admin'],
    admin: true,
    summary: 'Registrar análise ou resposta já enviada por canal privado',
    description,
    body: z.strictObject({ action: z.enum(['review', 'answered']) }),
    example: { action: 'review' },
    output: item,
    sample: { ...sample, state: 'review' },
    handle({ db, body, params, fail }) {
      const row = db
        .prepare(
          "UPDATE privacy_requests SET state=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND state=? RETURNING " +
            fields,
        )
        .get(body.action, params.id, body.action === 'review' ? 'received' : 'review')
      if (!row) fail(409, 'CONFLICT', 'Confira o estado do protocolo.')
      return row
    },
  })
}
