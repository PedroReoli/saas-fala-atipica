const { z } = require('zod')
const { randomUUID } = require('node:crypto')

const games = [
  'igual-diferente', 'cena-certa', 'adivinha', 'palavras', 'memoria-auditiva', 'monte-a-frase',
  'trilha-das-silabas', 'casa-das-rimas', 'cesto-das-coisas', 'antes-e-depois', 'mapa-dos-bichos',
]
const input = z.strictObject({
  requestId: z.uuid(),
  game: z.enum(games),
  category: z.string().trim().min(1).max(60),
  level: z.int().min(1).max(100),
  correct: z.int().min(0).max(100),
  wrong: z.int().min(0).max(100),
  seconds: z.int().min(0).max(86400),
  playedAt: z.iso.datetime(),
})
const result = input.extend({ id: z.uuid(), score: z.int().min(0).max(100) })
const page = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
})
const example = {
  requestId: '50784087-c6d4-402e-bb79-b39d2f1a4400',
  game: 'palavras',
  category: 'animais',
  level: 1,
  correct: 3,
  wrong: 1,
  seconds: 32,
  playedAt: '2026-12-20T10:00:00.000Z',
}
const sample = { ...example, id: '94bcbb65-89d4-4e8f-a9e0-69f0b786b04b', score: 75 }
const select = `SELECT id,request_id requestId,game,category,level,correct,wrong,seconds,played_at playedAt
 FROM attempts WHERE child_id=?`
function score(row) {
  return { ...row, score: Math.round((100 * row.correct) / (row.correct + row.wrong)) }
}
module.exports = function activity(route) {
  const path = '/children/:childId/attempts'
  route({
    method: 'post',
    path,
    roles: ['kid'],
    tag: 'Atividades',
    summary: 'Registrar uma rodada',
    description:
      'De 1 a 100 respostas. Duração em segundos. Repetir requestId e conteúdo devolve o registro original. Conteúdo diferente gera conflito.',
    body: input,
    output: result,
    example,
    sample,
    handle({ db, user, params: { childId }, body, fail, notify }) {
      const count = body.correct + body.wrong
      if (!count || count > 100 || Date.parse(body.playedAt) > Date.now() + 300000) {
        fail(400, 'INVALID_ATTEMPT', 'Confira a data e o total de respostas.')
      }
      const data = { ...body, playedAt: new Date(body.playedAt).toISOString() }
      const existing = db.prepare(select + ' AND request_id=?').get(childId, data.requestId)
      if (existing) {
        if (Object.keys(data).some((key) => existing[key] !== data[key])) {
          fail(409, 'REPLAY_CONFLICT', 'A identificação já pertence a outra rodada.')
        }
        return score(existing)
      }
      const id = randomUUID()
      db.prepare(
        `INSERT INTO attempts(id,child_id,actor_id,request_id,game,category,level,correct,wrong,seconds,played_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(
        id,
        childId,
        user.id,
        data.requestId,
        data.game,
        data.category,
        data.level,
        data.correct,
        data.wrong,
        data.seconds,
        data.playedAt,
      )
      notify('attempts')
      return score({ ...data, id })
    },
  })
  route({
    method: 'get',
    path,
    roles: ['kid', 'tutor', 'pro'],
    tag: 'Atividades',
    summary: 'Consultar histórico autorizado',
    description:
      'Ordem decrescente por horário UTC e identificador. A média e as conquistas consideram o histórico completo. Sem tentativas a média é nula.',
    query: page,
    output: z.strictObject({
      items: z.array(result),
      total: z.int(),
      average: z.int().nullable(),
      achievements: z.array(z.string()),
    }),
    sample: { items: [sample], total: 1, average: 75, achievements: ['Primeira rodada'] },
    handle({ db, params: { childId }, query }) {
      const items = db
        .prepare(select + ' ORDER BY played_at DESC,id DESC LIMIT ? OFFSET ?')
        .all(childId, query.limit, query.offset)
        .map(score)
      const { total, average, diversity } = db
        .prepare(
          `SELECT count(*) total,round(avg(100.0*correct/(correct+wrong))) average,
        count(distinct game) diversity FROM attempts WHERE child_id=?`,
        )
        .get(childId)
      const achievements = []
      if (total) achievements.push('Primeira rodada')
      if (diversity >= 3) achievements.push('Três jogos diferentes')
      if (total >= 10) achievements.push('Dez rodadas')
      return { items, total, average, achievements }
    },
  })
}
