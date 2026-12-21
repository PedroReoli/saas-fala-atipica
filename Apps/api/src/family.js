const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const path = '/children/:childId/family'
const roles = ['tutor']
const activity = z.enum(['feeling', 'event', 'challenge', 'achievement'])
const kind = z.enum([...activity.options, 'routine'])
const content = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .regex(/^[^\x00]*$/)
const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const id = z.uuid()
const row = z.strictObject({
  id,
  kind,
  content,
  starts: hour.nullable(),
  created: z.iso.datetime(),
  mine: z.boolean(),
  shared: z.boolean(),
})
const sample = { id: 'ca626fb0-2c74-49ce-bb71-08df97af7884' }
const receipt = z.strictObject({ id })
const hidden = (fail) => fail(404, 'NOT_FOUND', 'Registro indisponível.')
const conflict = (fail) => fail(409, 'CONFLICT', 'Confira os dados e o vínculo do responsável.')

module.exports = (register) => {
  const route = (spec) => register({ roles, tag: 'Família', ...spec })
  route({
    method: 'get',
    path,
    summary: 'Ler diário, álbum ou rotina familiar',
    description:
      'Apenas do próprio responsável. A rotina inclui passos autorizados para leitura. Páginas de até 20 itens.',
    query: z.strictObject({
      section: z.enum(['journal', 'album', 'routine']),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    }),
    output: z.strictObject({ items: z.array(row).max(20), more: z.boolean() }),
    sample: { items: [], more: false },
    handle({ db, user, params, query }) {
      const filters = {
        journal: "kind IN ('event','challenge','feeling')",
        album: "kind='achievement'",
        routine: "kind='routine'",
      }
      const items = db
        .prepare(
          `SELECT id,kind,content,starts,created,author=? mine,reader IS NOT NULL shared
        FROM family_entries e WHERE child_id=? AND content IS NOT NULL AND ${filters[query.section]}
        AND (author=? OR (kind='routine' AND reader=? AND EXISTS (
          SELECT 1 FROM care_links c WHERE c.child_id=e.child_id AND c.user_id=e.author)))
        ORDER BY starts,created DESC,id LIMIT 21 OFFSET ?`,
        )
        .all(user.id, params.childId, user.id, user.id, query.offset)
      return {
        items: items.slice(0, 20).map((r) => ({ ...r, mine: !!r.mine, shared: !!r.shared })),
        more: items.length > 20,
      }
    },
  })
  route({
    method: 'post',
    path,
    summary: 'Guardar uma lembrança ou um passo da rotina',
    description:
      'Privado por padrão. Para liberar um passo diário a outro responsável vinculado, indique seu e-mail em recipient. Horário local sem fuso.',
    body: z.union([
      z.strictObject({ kind: activity, content, requestId: id }),
      z.strictObject({
        kind: z.literal('routine'),
        content,
        requestId: id,
        starts: hour,
        recipient: z.email().max(254).optional(),
      }),
    ]),
    example: { kind: 'achievement', content: 'Escolheu a história de hoje.', requestId: sample.id },
    output: receipt,
    sample,
    handle(ctx) {
      const { db, user, params, body, fail } = ctx
      let reader = null
      if (body.recipient) {
        reader = db
          .prepare(
            `SELECT u.id FROM care_links l JOIN users u ON u.id=l.user_id
          WHERE child_id=? AND u.role='tutor' AND u.id<>? AND u.email=?`,
          )
          .get(params.childId, user.id, body.recipient)?.id
        if (!reader) conflict(fail)
        ctx.auditTarget = reader
      }
      const old = db
        .prepare('SELECT * FROM family_entries WHERE request_id=? AND author=?')
        .get(body.requestId, user.id)
      if (old) {
        if (
          old.child_id !== params.childId ||
          old.kind !== body.kind ||
          old.reader !== reader ||
          old.content !== body.content ||
          old.starts !== (body.starts ?? null)
        )
          conflict(fail)
        ctx.auditAction = 'replay'
        return { id: old.id }
      }
      const unique = randomUUID()
      db.prepare(
        'INSERT INTO family_entries(id,child_id,author,request_id,kind,content,starts,reader) VALUES(?,?,?,?,?,?,?,?)',
      ).run(
        unique,
        params.childId,
        user.id,
        body.requestId,
        body.kind,
        body.content,
        body.starts ?? null,
        reader,
      )
      ctx.auditAction = reader ? 'shared' : 'private'
      return { id: unique }
    },
  })
  route({
    method: 'patch',
    path: path + '/:entryId',
    summary: 'Encerrar acesso ou apagar registro familiar',
    description: 'Somente o autor. Apagar remove o conteúdo do banco ativo. Revogar mantém o passo privado.',
    body: z.strictObject({ action: z.enum(['revoke', 'erase']) }),
    example: { action: 'erase' },
    output: receipt,
    sample,
    handle(ctx) {
      const { db, user, params, body, fail } = ctx
      const entry = db
        .prepare(
          'SELECT reader FROM family_entries WHERE id=? AND child_id=? AND author=? AND content IS NOT NULL',
        )
        .get(params.entryId, params.childId, user.id)
      if (!entry) hidden(fail)
      ctx.auditTarget = entry.reader
      db.prepare(
        "UPDATE family_entries SET reader=NULL,content=CASE WHEN ?='erase' THEN NULL ELSE content END,starts=CASE WHEN ?='erase' THEN NULL ELSE starts END WHERE id=?",
      ).run(body.action, body.action, params.entryId)
      return { id: params.entryId }
    },
  })
}
