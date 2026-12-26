const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const path = '/children/:childId/team'
const id = z.string().regex(/^[\w-]{1,128}$/)
const person = z.strictObject({ id, name: z.string() })
const pair = z.strictObject({
  first: person,
  second: person,
  version: z.int().nonnegative(),
  channel: z.uuid().nullable(),
})
const example = {
  first: { id: 'pro-1', name: 'Ana' },
  second: { id: 'pro-2', name: 'Luís' },
  version: 0,
  channel: null,
}
const unavailable = (fail) => fail(404, 'NOT_FOUND', 'Conversa indisponível.')
const conflict = (fail) => fail(409, 'CONFLICT', 'A situação mudou. Atualize antes de continuar.')

function pairs({ db, params, user }) {
  const rows = db
    .prepare(
      `SELECT a.id firstId,a.name firstName,b.id secondId,b.name secondName,c.id channel,
    (SELECT count(*)*2 FROM team_channels h WHERE h.child_id=x.child_id AND h.first_id=a.id AND h.second_id=b.id)
      - (c.id IS NOT NULL) version
    FROM care_links x JOIN users a ON a.id=x.user_id AND a.role='pro'
    JOIN care_links y ON y.child_id=x.child_id AND y.user_id>x.user_id
    JOIN users b ON b.id=y.user_id AND b.role='pro'
    LEFT JOIN team_channels c ON c.child_id=x.child_id AND c.first_id=a.id AND c.second_id=b.id AND c.closed_at IS NULL
    WHERE x.child_id=? AND (?='tutor' OR (? IN (a.id,b.id) AND c.id IS NOT NULL))
    AND (c.id IS NULL OR EXISTS (SELECT 1 FROM care_links l WHERE l.child_id=x.child_id AND l.user_id=c.tutor_id))
    ORDER BY a.id,b.id`,
    )
    .all(params.childId, user.role, user.id)
  return rows.map((r) => ({
    first: { id: r.firstId, name: r.firstName },
    second: { id: r.secondId, name: r.secondName },
    channel: r.channel,
    version: r.version,
  }))
}

function authorized(ctx) {
  const { params, user, fail } = ctx
  const row = pairs(ctx).find((p) => p.channel === params.channelId)
  if (!row) unavailable(fail)
  ctx.auditResource = params.channelId
  ctx.auditTarget = row.first.id === user.id ? row.second.id : row.first.id
}

module.exports = (route) => {
  route({
    method: 'get',
    path,
    roles: ['tutor', 'pro'],
    summary: 'Consultar duplas da equipe',
    description:
      'Responsável vê as combinações disponíveis. Profissional vê somente as próprias conversas autorizadas.',
    output: z.strictObject({ items: z.array(pair).max(10) }),
    sample: { items: [example] },
    handle: (ctx) => ({ items: pairs(ctx) }),
  })
  route({
    method: 'post',
    path,
    roles: ['tutor'],
    summary: 'Autorizar ou encerrar conversa entre dois profissionais',
    description:
      'Enviar os identificadores na ordem recebida. Para abrir confirme termsVersion 1. Para encerrar informe o canal vigente. Nova autorização começa sem histórico.',
    body: z.strictObject({
      first: id,
      second: id,
      version: z.int().nonnegative(),
      channel: z.uuid().nullable(),
      termsVersion: z.literal('1').optional(),
    }),
    example: { first: 'pro-1', second: 'pro-2', version: 0, channel: null, termsVersion: '1' },
    output: pair,
    sample: { ...example, version: 1, channel: '78f45490-588e-4510-a1b3-a583c944681e' },
    handle(ctx) {
      const { body, params, user, db, fail } = ctx
      const row = pairs(ctx).find((p) => p.first.id === body.first && p.second.id === body.second)
      if (!row) unavailable(fail)
      if (row.version !== body.version || row.channel !== body.channel) conflict(fail)
      if (!body.channel && body.termsVersion !== '1')
        fail(400, 'TERMS_REQUIRED', 'Leia e confirme o termo vigente antes de iniciar a conversa.')
      const channel = body.channel ?? randomUUID()
      ctx.auditResource = channel
      ctx.auditAction = body.channel ? 'close' : 'grant'
      if (body.channel)
        db.prepare('UPDATE team_channels SET closed_at=CURRENT_TIMESTAMP,closed_by=? WHERE id=?').run(
          user.id,
          channel,
        )
      else
        db.prepare(
          'INSERT INTO team_channels(id,child_id,first_id,second_id,tutor_id,terms_version) VALUES(?,?,?,?,?,?)',
        ).run(channel, params.childId, body.first, body.second, user.id, body.termsVersion ?? null)
      return { ...row, version: row.version + 1, channel: body.channel ? null : channel }
    },
  })
  const messages = path + '/:channelId/messages'
  const content = z
    .string()
    .trim()
    .min(1)
    .max(1000)
    .regex(/^[^\x00]*$/)
  route({
    method: 'get',
    path: messages,
    roles: ['pro'],
    summary: 'Ler conversa autorizada',
    description:
      'Até 30 mensagens por página em ordem decrescente. Informe before com a última sequência para ler as anteriores.',
    query: z.strictObject({ before: z.coerce.number().int().positive().optional() }),
    output: z.strictObject({
      items: z
        .array(z.strictObject({ seq: z.int().positive(), sender: id, content, sentAt: z.iso.datetime() }))
        .max(30),
    }),
    sample: { items: [] },
    handle(ctx) {
      authorized(ctx)
      return {
        items: ctx.db
          .prepare(
            `SELECT seq,sender,content,sent_at sentAt FROM team_messages
        WHERE channel_id=? AND seq<? ORDER BY seq DESC LIMIT 30`,
          )
          .all(ctx.params.channelId, ctx.query.before ?? Number.MAX_SAFE_INTEGER),
      }
    },
  })
  const receipt = { requestId: '7b3e09ec-a0cd-4efb-9d59-1c8eaae252f1' }
  route({
    method: 'post',
    path: messages,
    roles: ['pro'],
    summary: 'Enviar mensagem para a dupla',
    description:
      'O servidor verifica os três vínculos e as licenças a cada envio. Repetir o mesmo pedido devolve o recibo original.',
    body: z.strictObject({ requestId: z.uuid(), content }),
    example: { ...receipt, content: 'Podemos alinhar a próxima atividade?' },
    output: z.strictObject({ requestId: z.uuid() }),
    sample: receipt,
    handle(ctx) {
      authorized(ctx)
      const { db, user, params, body, fail } = ctx
      const saved = db
        .prepare('SELECT channel_id,content FROM team_messages WHERE sender=? AND request_id=?')
        .get(user.id, body.requestId)
      if (saved && (saved.channel_id !== params.channelId || saved.content !== body.content)) conflict(fail)
      if (!saved)
        db.prepare('INSERT INTO team_messages(channel_id,sender,request_id,content) VALUES(?,?,?,?)').run(
          params.channelId,
          user.id,
          body.requestId,
          body.content,
        )
      ctx.auditAction = saved ? 'replay' : 'sent'
      return { requestId: body.requestId }
    },
  })
}
module.exports.authorized = authorized
