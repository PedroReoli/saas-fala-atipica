const { z } = require('zod')
const fields = {
  id: z.uuid(),
  slot: z.int().min(1).max(5),
  goalVersion: z.int().positive(),
  skill: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\x00-\x1f]*$/),
  horizon: z.enum(['short', 'medium', 'long']),
  opportunities: z.int().min(1).max(1000),
  occurrences: z.int().min(0).max(1000),
}
const item = z.strictObject({ ...fields, observedAt: z.iso.datetime() })
const example = {
  id: '15cb9c07-a621-446d-8195-5eca26eb66d4',
  slot: 1,
  goalVersion: 1,
  skill: 'Escolher uma figura',
  horizon: 'short',
  occurrences: 3,
  opportunities: 5,
}
const sample = { ...example, observedAt: '2026-12-21T10:00:00.000Z' }
const columns =
  'id,slot,goal_version goalVersion,skill,horizon,opportunities,occurrences,observed_at observedAt'
const common = {
  tag: 'Plano compartilhado',
  path: '/children/:childId/care-plan/observations',
  roles: ['pro'],
}
module.exports = (register) => {
  register({
    ...common,
    method: 'get',
    summary: 'Consultar observações próprias por habilidade',
    description: 'Até 30 por página. A posição pode ter versões de objetivos diferentes.',
    query: z.strictObject({
      slot: z.coerce.number().int().min(1).max(5),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    }),
    output: z.strictObject({ items: z.array(item).max(30) }),
    sample: { items: [sample] },
    handle({ db, params, user, query }) {
      return {
        items: db
          .prepare(
            'SELECT ' +
              columns +
              ' FROM skill_observations WHERE child_id=? AND pro_id=? AND slot=? ORDER BY observed_at DESC,id DESC LIMIT 30 OFFSET ?',
          )
          .all(params.childId, user.id, query.slot, query.offset),
      }
    },
  })
  register({
    ...common,
    method: 'post',
    summary: 'Registrar observação privada do profissional',
    description:
      'Informe a versão salva e um identificador novo por observação. As ocorrências não podem exceder as oportunidades.',
    body: z.strictObject(fields),
    example,
    output: item,
    sample,
    handle(ctx) {
      const { db, body, params, user, fail } = ctx
      if (body.occurrences > body.opportunities) fail(400, 'INVALID_COUNT', 'Confira as quantidades.')
      const conflict = () => fail(409, 'CONFLICT', 'Atualize o plano antes de registrar.')
      const prior = db
        .prepare('SELECT ' + columns + ' FROM skill_observations WHERE child_id=? AND pro_id=? AND id=?')
        .get(params.childId, user.id, body.id)
      if (prior) {
        if (Object.keys(fields).some((key) => prior[key] !== body[key])) conflict()
        ctx.auditAction = 'replay'
        return prior
      }
      const saved = db
        .prepare(
          `INSERT INTO skill_observations(id,child_id,pro_id,slot,goal_version,skill,horizon,opportunities,occurrences)
   SELECT ?,child_id,pro_id,slot,version,?,?,?,? FROM care_goals WHERE child_id=? AND pro_id=? AND slot=? AND version=?
   ON CONFLICT DO NOTHING RETURNING ` + columns,
        )
        .get(
          body.id,
          body.skill,
          body.horizon,
          body.opportunities,
          body.occurrences,
          params.childId,
          user.id,
          body.slot,
          body.goalVersion,
        )
      if (!saved) conflict()
      return saved
    },
  })
}
