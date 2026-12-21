const { z } = require('zod')
const game = z.enum(require('./games'))
const text = limit => z.string().trim().min(1).max(limit).regex(/^[^\x00]*$/)
const draft = z.strictObject({
  goal: text(180),
  guidance: text(500),
  game,
  status: z.enum(['active', 'completed', 'paused']),
  version: z.int().nonnegative(),
})
const item = draft.extend({
  proId: z.string(), name: z.string(), version: z.int().positive(), updatedAt: z.iso.datetime(),
})
const example = {
  goal: 'Relacionar figuras a palavras',
  guidance: 'Escolham uma fruta e busquem uma figura parecida.',
  game: 'palavras', status: 'active', version: 0,
}
const sample = { ...example, proId: 'pro-1', name: 'Profissional', version: 1, updatedAt: '2026-12-20T12:00:00.000Z' }
const shared = { path: '/children/:childId/care-plan', tag: 'Plano compartilhado' }
const from = ` FROM care_goals g
  JOIN care_links l ON l.child_id=g.child_id AND l.user_id=g.pro_id
  JOIN users u ON u.id=g.pro_id AND u.role='pro' WHERE g.child_id=?`
const fields = 'SELECT g.pro_id proId,u.name,g.goal,g.guidance,g.game,g.status,g.version,g.updated_at updatedAt'
const slot = z.int().min(1).max(5)
const numbered = item.extend({ slot })
const goals = shared.path + '/goals'

function registerGoals(register, multiple) {
  const path = multiple ? goals : shared.path
  const select = fields + (multiple ? ',g.slot' : '') + from
  const row = multiple ? numbered : item
  const result = multiple ? { ...sample, slot: 1 } : sample
  register({
    path, tag: shared.tag, method: 'get', roles: ['pro', 'tutor'],
    summary: multiple ? 'Consultar o plano completo' : 'Consultar o objetivo principal de cada autor',
    description: 'Objetivos pausados aparecem apenas para o autor. Sem notas privadas.',
    output: z.strictObject({ items: z.array(row).max(multiple ? 25 : 5) }), sample: { items: [result] },
    handle({ db, params, user }) {
      const query = select + (multiple ? '' : ' AND g.slot=1') +
        " AND (g.status<>'paused' OR g.pro_id=?) ORDER BY u.name,g.pro_id,g.slot"
      return { items: db.prepare(query).all(params.childId, user.id) }
    },
  })
  register({
    path, tag: shared.tag, method: 'post', roles: ['pro'],
    summary: multiple ? 'Salvar um dos cinco objetivos próprios' : 'Salvar o objetivo principal',
    description: 'Versão zero cria. Versão atual edita. Ativo ou concluído compartilha com a equipe e os responsáveis. Pausar retira o compartilhamento.',
    body: multiple ? draft.extend({ slot }) : draft, output: row,
    example: multiple ? { ...example, slot: 1 } : example, sample: result,
    handle(ctx) {
      const { db, params: { childId }, user, body, notify, fail } = ctx
      const position = body.slot ?? 1
      const find = db.prepare(select + ' AND g.pro_id=? AND g.slot=?')
      const current = find.get(childId, user.id, position)
      if ((current?.version ?? 0) !== body.version)
        fail(409, 'CONFLICT', 'O objetivo mudou. Atualize o plano antes de salvar.')
      db.prepare(`INSERT INTO care_goals(child_id,pro_id,slot,goal,guidance,game,status,updated_at,version)
        VALUES (?,?,?,?,?,?,?,?,1) ON CONFLICT(child_id,pro_id,slot) DO UPDATE SET goal=excluded.goal,
        guidance=excluded.guidance,game=excluded.game,status=excluded.status,
        updated_at=excluded.updated_at,version=care_goals.version+1`)
        .run(childId, user.id, position, body.goal, body.guidance, body.game, body.status, new Date().toISOString())
      ctx.auditAction = multiple ? position + '.' + body.status : body.status
      notify('care-plan')
      return find.get(childId, user.id, position)
    },
  })
}

module.exports = function carePlan(register) {
  registerGoals(register, false)
  registerGoals(register, true)
  register({
    method: 'get', path: goals + '/history', tag: shared.tag, roles: ['pro'],
    summary: 'Consultar histórico privado de um objetivo próprio',
    description: 'Até 20 versões anteriores à atual, incluindo pausas por desvinculação.',
    query: z.strictObject({ slot: z.string().regex(/^[1-5]$/) }),
    output: z.strictObject({ items: z.array(numbered).max(20) }), sample: { items: [{ ...sample, slot: 1 }] },
    handle({ db, params, user, query }) {
      const history = fields + ',g.slot FROM goal_history g JOIN users u ON u.id=g.pro_id' +
        ' WHERE g.child_id=? AND g.pro_id=? AND g.slot=? ORDER BY g.version DESC LIMIT 20'
      return { items: db.prepare(history).all(params.childId, user.id, Number(query.slot)) }
    },
  })
  register({
    method: 'get', path: '/children/:childId/recommendations', tag: shared.tag, roles: ['kid'],
    summary: 'Listar jogos sugeridos',
    description: 'Somente jogos ativos do objetivo principal de cada autor ou de todo o plano com scope=all.',
    query: z.strictObject({ scope: z.literal('all').optional() }),
    output: z.strictObject({ games: z.array(game).max(game.options.length) }), sample: { games: ['palavras'] },
    handle({ db, params, query }) {
      const filter = query.scope === 'all' ? '' : ' AND g.slot=1'
      const rows = db.prepare('SELECT DISTINCT g.game' + from + filter + " AND g.status='active' ORDER BY g.game").all(params.childId)
      return { games: rows.map(row => row.game) }
    },
  })
}
