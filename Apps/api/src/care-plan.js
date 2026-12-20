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
const select = 'SELECT g.pro_id proId,u.name,g.goal,g.guidance,g.game,g.status,g.version,g.updated_at updatedAt' + from

module.exports = function carePlan(register) {
  register({
    ...shared, method: 'get', roles: ['pro', 'tutor'],
    summary: 'Consultar objetivos da equipe',
    description: 'Até cinco objetivos atuais. Objetivos pausados aparecem apenas para o autor. Sem notas privadas.',
    output: z.strictObject({ items: z.array(item).max(5) }), sample: { items: [sample] },
    handle({ db, params, user }) {
      const items = db.prepare(select + " AND (g.status<>'paused' OR g.pro_id=?) ORDER BY u.name,g.pro_id")
        .all(params.childId, user.id)
      return { items }
    },
  })
  register({
    ...shared, method: 'post', roles: ['pro'], summary: 'Salvar objetivo do próprio profissional',
    description: 'Versão zero cria. Versão atual edita. Ativo ou concluído compartilha com a equipe e os responsáveis. Pausar retira o compartilhamento.',
    body: draft, output: item, example, sample,
    handle(ctx) {
      const { db, params: { childId }, user, body, notify, fail } = ctx
      const current = db.prepare(select + ' AND g.pro_id=?').get(childId, user.id)
      if ((current?.version ?? 0) !== body.version)
        fail(409, 'CONFLICT', 'O objetivo mudou. Atualize o plano antes de salvar.')
      db.prepare(`INSERT INTO care_goals(child_id,pro_id,goal,guidance,game,status,updated_at,version)
        VALUES (?,?,?,?,?,?,?,1) ON CONFLICT(child_id,pro_id) DO UPDATE SET goal=excluded.goal,
        guidance=excluded.guidance,game=excluded.game,status=excluded.status,
        updated_at=excluded.updated_at,version=care_goals.version+1`)
        .run(childId, user.id, body.goal, body.guidance, body.game, body.status, new Date().toISOString())
      ctx.auditAction = body.status
      notify('care-plan')
      return db.prepare(select + ' AND g.pro_id=?').get(childId, user.id)
    },
  })
  register({
    method: 'get', path: '/children/:childId/recommendations', tag: shared.tag, roles: ['kid'],
    summary: 'Listar jogos sugeridos',
    description: 'Somente identificadores de jogos de objetivos ativos. Não expõe nomes, instruções ou conteúdo clínico.',
    output: z.strictObject({ games: z.array(game).max(5) }), sample: { games: ['palavras'] },
    handle({ db, params }) {
      const rows = db.prepare('SELECT DISTINCT g.game' + from + " AND g.status='active' ORDER BY g.game").all(params.childId)
      return { games: rows.map(row => row.game) }
    },
  })
}
