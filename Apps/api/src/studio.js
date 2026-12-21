const { z } = require('zod')
const path = '/children/:childId/studio'
const figure = z.enum([
  'Sol',
  'Lua',
  'Flor',
  'Árvore',
  'Casa',
  'Peixe',
  'Gato',
  'Cachorro',
  'Maçã',
  'Banana',
  'Livro',
  'Carro',
])
const text = (n) =>
  z
    .string()
    .trim()
    .min(1)
    .max(n)
    .regex(/^[^\x00-\x1f]*$/)
const publicTask = z.strictObject({
  id: z.uuid(),
  prompt: text(140),
  options: z.array(figure).min(2).max(5),
  mode: z.enum(['picture', 'word']),
})
const draft = publicTask.extend({
  skill: text(60),
  answer: figure,
  days: z.int().min(1).max(90),
  rounds: z.int().min(1).max(20),
})
const report = draft.extend({
  expiresAt: z.iso.datetime(),
  active: z.boolean(),
  played: z.int(),
  correct: z.int(),
  last: z.iso.datetime().nullable(),
})
const demo = {
  id: 'bd410c57-46c0-430d-8d6c-954dacd2e0f7',
  prompt: 'Onde está a flor?',
  options: ['Sol', 'Flor'],
  mode: 'picture',
}
const example = { ...demo, skill: 'Vocabulário', answer: 'Flor', days: 7, rounds: 3 }
const receipt = z.strictObject({ id: z.uuid() })
const sample = { id: demo.id }
const fields = `SELECT t.id,t.config,t.expires_at expiresAt,t.stopped,
 (SELECT count(*) FROM studio_answers WHERE task_id=t.id) played,
 (SELECT count(*) FROM studio_answers WHERE task_id=t.id AND correct=1) correct,
 (SELECT max(answered_at) FROM studio_answers WHERE task_id=t.id) last
 FROM studio_tasks t JOIN care_links l ON l.user_id=t.pro_id AND l.child_id=t.child_id
 WHERE t.child_id=?`
const pending = ` AND t.stopped=0 AND t.expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')
 AND (SELECT count(*) FROM studio_answers WHERE task_id=t.id)<json_extract(t.config,'$.rounds')`
const missing = (fail) => fail(404, 'NOT_FOUND', 'Atividade indisponível.')
const conflict = (fail) => fail(409, 'CONFLICT', 'Atualize as atividades e tente de novo.')
module.exports = (register) => {
  const route = (spec) => register({ path, tag: 'Oficina de atividades', roles: ['pro'], ...spec })
  route({
    method: 'post',
    summary: 'Prescrever atividade personalizada',
    description:
      'Use UUID novo por prescrição. Até cinco atividades simultâneas por autor e criança. A validade começa na confirmação.',
    body: draft,
    example,
    output: receipt,
    sample,
    handle({ db, params, user, body, fail }) {
      const { id, options, answer } = body
      if (!options.includes(answer) || new Set(options).size !== options.length)
        fail(400, 'INVALID_INPUT', 'Escolha alternativas distintas e uma resposta entre elas.')
      const config = JSON.stringify(body)
      const existing = db.prepare('SELECT * FROM studio_tasks WHERE id=?').get(id)
      if (existing) {
        if (existing.child_id !== params.childId || existing.pro_id !== user.id || existing.config !== config)
          conflict(fail)
        return { id }
      }
      if (
        db.prepare(fields + ' AND t.pro_id=?' + pending + ' LIMIT 5').all(params.childId, user.id).length >= 5
      )
        conflict(fail)
      db.prepare('INSERT INTO studio_tasks(id,child_id,pro_id,config,expires_at) VALUES(?,?,?,?,?)').run(
        id,
        params.childId,
        user.id,
        config,
        new Date(Date.now() + body.days * 86400000).toISOString(),
      )
      return { id }
    },
  })
  route({
    method: 'get',
    summary: 'Acompanhar atividades próprias',
    description: 'Atividades disponíveis primeiro e depois as mais recentes, 20 por página.',
    query: z.strictObject({ offset: z.coerce.number().int().min(0).max(100000).default(0) }),
    output: z.strictObject({ items: z.array(report).max(20) }),
    sample: { items: [] },
    handle({ db, params, user, query }) {
      const rows = db
        .prepare(
          fields + ` AND t.pro_id=? ORDER BY (1=1 ${pending}) DESC,t.created_at DESC,t.id LIMIT 20 OFFSET ?`,
        )
        .all(params.childId, user.id, query.offset)
      return {
        items: rows.map(({ config, stopped, ...row }) => {
          const data = JSON.parse(config)
          return {
            ...data,
            ...row,
            active: !stopped && Date.parse(row.expiresAt) > Date.now() && row.played < data.rounds,
          }
        }),
      }
    },
  })
  route({
    method: 'post',
    path: path + '/:taskId/stop',
    summary: 'Encerrar uma atividade própria',
    description: 'Encerra novas rodadas sem apagar os resultados.',
    body: z.strictObject({}),
    example: {},
    output: receipt,
    sample,
    handle({ db, params, user, fail }) {
      if (
        !db
          .prepare('UPDATE studio_tasks SET stopped=1 WHERE child_id=? AND pro_id=? AND id=?')
          .run(params.childId, user.id, params.taskId).changes
      )
        missing(fail)
      return { id: params.taskId }
    },
  })
  route({
    method: 'get',
    roles: ['kid'],
    path: path + '/play',
    summary: 'Abrir brincadeiras disponíveis',
    description: 'Somente instrução, alternativas e formato. A resposta fica no servidor.',
    output: z.strictObject({ items: z.array(publicTask).max(25) }),
    sample: { items: [demo] },
    handle({ db, params }) {
      const rows = db
        .prepare(fields + pending + ' ORDER BY t.created_at DESC,t.id LIMIT 25')
        .all(params.childId)
      return {
        items: rows.map(({ config }) => {
          const { id, prompt, mode, options } = JSON.parse(config)
          return { id, prompt, mode, options }
        }),
      }
    },
  })
  route({
    method: 'post',
    roles: ['kid'],
    path: path + '/:taskId/answers',
    summary: 'Registrar uma escolha',
    description: 'O servidor avalia a alternativa. Reenvie o mesmo UUID e escolha se perder o recibo.',
    body: z.strictObject({ id: z.uuid(), choice: figure }),
    example: { id: 'd394ea4a-d44d-403b-8172-c1304b44e40b', choice: 'Flor' },
    output: receipt.extend({ correct: z.boolean() }),
    sample: { id: 'd394ea4a-d44d-403b-8172-c1304b44e40b', correct: true },
    handle({ db, user, params, fail, body }) {
      const { id, choice } = body
      const found = db.prepare(fields + ' AND t.id=?').get(params.childId, params.taskId)
      if (!found || found.stopped) missing(fail)
      const previous = db.prepare('SELECT * FROM studio_answers WHERE id=?').get(id)
      if (previous) {
        if (previous.kid_id !== user.id || previous.task_id !== params.taskId || previous.choice !== choice)
          conflict(fail)
        return { id, correct: Boolean(previous.correct) }
      }
      const task = JSON.parse(found.config)
      if (found.played >= task.rounds || Date.parse(found.expiresAt) <= Date.now()) missing(fail)
      if (!task.options.includes(choice)) fail(400, 'INVALID_INPUT', 'Escolha uma das alternativas.')
      const correct = task.answer === choice
      db.prepare('INSERT INTO studio_answers(id,task_id,kid_id,choice,correct) VALUES(?,?,?,?,?)').run(
        id,
        params.taskId,
        user.id,
        choice,
        Number(correct),
      )
      return { id, correct }
    },
  })
}
