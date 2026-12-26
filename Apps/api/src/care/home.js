const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const path = '/children/:childId/home'
const id = z.uuid()
const day = z.iso.date().regex(/^(19|20|21)/)
const entry = z.strictObject({
  kind: z.enum(['activity', 'event']),
  day,
  starts: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  content: z.string().trim().min(1).max(250).regex(/^[^\x00]+$/),
})
const receipt = z.strictObject({ id })
const sample = { id: 'ca626fb0-2c74-49ce-bb71-08df97af7884' }

module.exports = (register) => {
  const route = (spec) => register({ roles: ['tutor'], tag: 'Família', ...spec })
  route({
    method: 'get',
    path,
    summary: 'Consultar calendário particular de casa',
    description: 'Sete dias civis desde from, inclusive. Máximo de dez registros por dia e responsável.',
    query: z.strictObject({ from: day }),
    output: z.strictObject({ items: z.array(entry.extend({ id })).max(70) }),
    sample: { items: [] },
    handle({ db, user, params, query }) {
      return { items: db.prepare(`SELECT id,kind,day,starts,content FROM home_entries
        WHERE child_id=? AND author=? AND day BETWEEN ? AND date(?, '+6 days')
        AND content IS NOT NULL ORDER BY day,starts,id LIMIT 70`)
        .all(params.childId, user.id, query.from, query.from) }
    },
  })
  route({
    method: 'post',
    path,
    summary: 'Planejar atividade ou guardar acontecimento',
    description: 'Dia e horário civis, sem conversão de fuso ou envio de lembrete. Mesmo requestId exige o mesmo conteúdo.',
    body: entry.extend({ requestId: id }),
    example: { requestId: sample.id, kind: 'activity', day: '2027-01-01', starts: '09:00', content: 'Ler um livro' },
    output: receipt,
    sample,
    handle(ctx) {
      const { db, user, params, body, fail } = ctx
      const old = db.prepare('SELECT * FROM home_entries WHERE author=? AND request_id=?').get(user.id, body.requestId)
      if (old) {
        if (old.child_id !== params.childId || Object.keys(entry.shape).some(key => body[key] !== old[key]))
          fail(409, 'CONFLICT', 'Atualize o calendário antes de tentar novamente.')
        ctx.auditAction = 'replay'
        return { id: old.id }
      }
      const count = db.prepare(`SELECT count(*) n FROM home_entries
        WHERE child_id=? AND author=? AND day=? AND content IS NOT NULL`).get(params.childId, user.id, body.day)
      if (count.n >= 10) fail(409, 'DAY_FULL', 'Esse dia já tem dez registros.')
      const unique = randomUUID()
      db.prepare('INSERT INTO home_entries(id,child_id,author,request_id,kind,day,starts,content) VALUES(?,?,?,?,?,?,?,?)')
        .run(unique, params.childId, user.id, body.requestId, body.kind, body.day, body.starts, body.content)
      ctx.auditResource = unique
      return { id: unique }
    },
  })
  route({
    method: 'delete',
    path: path + '/:entryId',
    summary: 'Apagar atividade ou acontecimento particular',
    description: 'Apenas o autor pode remover os dados. O identificador continua reservado.',
    output: receipt,
    sample,
    handle(ctx) {
      const { db, user, params, fail } = ctx
      if (!db.prepare(`UPDATE home_entries SET content=NULL,day=NULL,starts=NULL
        WHERE id=? AND author=? AND child_id=? AND content IS NOT NULL`).run(params.entryId, user.id, params.childId).changes)
        fail(404, 'NOT_FOUND', 'Registro indisponível.')
      ctx.auditResource = params.entryId
      return { id: params.entryId }
    },
  })
}
