const { randomUUID } = require('node:crypto')
const { z } = require('zod')
const { authorized } = require('./team-chat')

const level = z.int().min(1).max(3)
const limits = z.strictObject({ min: level, max: level, adaptive: z.boolean() })
const policy = limits.extend({ revision: z.uuid().nullable() })
const defaults = { min: 1, max: 3, adaptive: false }
const plan = '/children/:childId/care-plan'
const common = { roles: ['pro'], tag: 'Plano compartilhado' }
const conflict = (fail) => fail(409, 'CONFLICT', 'Atualize os dados antes de tentar novamente.')

function load(db, childId) {
  return db.prepare(`SELECT p.min_level min,p.max_level max,p.adaptive,p.revision,
    EXISTS (SELECT 1 FROM care_links l WHERE l.user_id=p.author AND l.child_id=p.child_id) active
    FROM practice_levels p WHERE p.child_id=?`).get(childId)
}

function effective(row) {
  return row?.active ? { min: row.min, max: row.max, adaptive: Boolean(row.adaptive) } : defaults
}

function difficulty(register) {
  register({
    ...common, path: '/children/:childId/practice/difficulty', roles: ['kid'], method: 'get',
    summary: 'Consultar níveis da próxima atividade', description: 'Somente limites ativos, sem identidade profissional.',
    output: limits, sample: defaults,
    handle({ db, params }) { return effective(load(db, params.childId)) },
  })
  const path = plan + '/difficulty'
  const sample = { ...defaults, revision: null }
  register({
    ...common, path, method: 'get', output: policy, sample,
    summary: 'Consultar limites dos jogos', description: 'Configuração única para a equipe da criança.',
    handle({ db, params }) {
      const row = load(db, params.childId)
      return { ...effective(row), revision: row?.revision ?? null }
    },
  })
  register({
    ...common, path, method: 'post', body: policy, example: sample, output: policy,
    sample: { ...defaults, revision: '15cb9c07-a621-446d-8195-5eca26eb66d4' },
    summary: 'Configurar níveis de jogo', description: 'Informe a revisão lida e limites de 1 a 3, em ordem crescente ou iguais.',
    handle({ db, params, user, body, fail }) {
      if (body.min > body.max) fail(400, 'INVALID_INPUT', 'Confira os níveis.')
      if ((load(db, params.childId)?.revision ?? null) !== body.revision) conflict(fail)
      const revision = randomUUID()
      db.prepare(`INSERT INTO practice_levels(child_id,author,min_level,max_level,adaptive,revision)
        VALUES(?,?,?,?,?,?) ON CONFLICT(child_id) DO UPDATE SET author=excluded.author,
        min_level=excluded.min_level,max_level=excluded.max_level,adaptive=excluded.adaptive,
        revision=excluded.revision`).run(params.childId, user.id, body.min, body.max, Number(body.adaptive), revision)
      return { ...body, revision }
    },
  })
}

function timeline(register) {
  register({
    ...common, path: plan + '/observations/:observationId/months', method: 'get',
    summary: 'Comparar observações privadas ao longo do tempo',
    description: 'Até 12 meses UTC com registros para o mesmo objetivo, versão, habilidade, autor e horizonte.',
    output: z.strictObject({ items: z.array(z.strictObject({
      month: z.string().regex(/^\d{4}-\d{2}$/), opportunities: z.int().positive(),
      occurrences: z.int().nonnegative(), samples: z.int().positive(),
    })).max(12) }),
    sample: { items: [] },
    handle({ db, params, user, fail }) {
      const reference = db.prepare(`SELECT slot,goal_version,skill,horizon FROM skill_observations
          WHERE id=? AND child_id=? AND pro_id=?`).get(params.observationId, params.childId, user.id)
      if (!reference) fail(404, 'NOT_FOUND', 'Observação indisponível.')
      const { slot, goal_version, skill, horizon } = reference
      const items = db.prepare(`SELECT substr(observed_at,1,7) month, sum(opportunities) opportunities,
          sum(occurrences) occurrences, count(*) samples FROM skill_observations
          WHERE child_id=? AND pro_id=? AND slot=? AND goal_version=? AND skill=? AND horizon=?
          GROUP BY month ORDER BY month DESC LIMIT 12`)
        .all(params.childId, user.id, slot, goal_version, skill, horizon)
      return { items: items.reverse() }
    },
  })
}

const labels = { activity: 'Atividade', plan: 'Plano conjunto', meeting: 'Ata de reunião' }
const kind = z.enum(['activity', 'plan', 'meeting'])
const line = (max) => z.string().trim().min(1).max(max).regex(/^[^\x00-\x1f]*$/)
const uuid = 'd94fae68-fc51-4288-b25c-fead47e1c82d'

function collaboration(register) {
  const shared = { ...common, path: '/children/:childId/team/:channelId/records' }
  register({
    ...shared, method: 'post', summary: 'Registrar plano, ata ou atividade para a dupla',
    description: 'Publicado na conversa já autorizada e sujeito à mesma política de retenção.',
    body: z.strictObject({ requestId: z.uuid(), kind, title: line(100), detail: line(550), action: line(220) }),
    example: { requestId: uuid, kind: 'activity', title: 'Escolha', detail: 'Duas figuras', action: 'Rever no próximo encontro' },
    output: z.strictObject({ requestId: z.uuid() }), sample: { requestId: uuid },
    handle(ctx) {
      authorized(ctx)
      const { db, params, user, body, fail } = ctx
      const content = [labels[body.kind] + ' · ' + body.title, body.detail, 'Próximo passo · ' + body.action].join('\n')
      const prior = db.prepare(`SELECT m.channel_id,m.content,l.kind FROM team_messages m
        LEFT JOIN practice_labels l ON m.seq=l.seq WHERE m.sender=? AND m.request_id=?`).get(user.id, body.requestId)
      if (prior) {
        if (prior.channel_id !== params.channelId || prior.content !== content || prior.kind !== body.kind) conflict(fail)
        ctx.auditAction = 'replay'
      } else {
        const row = db.prepare('INSERT INTO team_messages(channel_id,sender,request_id,content) VALUES (?,?,?,?)')
          .run(params.channelId, user.id, body.requestId, content)
        db.prepare('INSERT INTO practice_labels(seq,channel_id,kind) VALUES(?,?,?)')
          .run(row.lastInsertRowid, params.channelId, body.kind)
        ctx.auditAction = body.kind
      }
      return { requestId: body.requestId }
    },
  })
  register({
    ...shared, method: 'get', summary: 'Consultar registros por categoria na conversa',
    description: 'Até 20 itens em ordem decrescente. Informe before para continuar.',
    query: z.strictObject({ kind, before: z.coerce.number().int().positive().optional() }),
    output: z.strictObject({ items: z.array(z.strictObject({
      seq: z.int().positive(), content: z.string().max(1000), sentAt: z.iso.datetime(), sender: z.string(),
    })).max(20) }), sample: { items: [] },
    handle(ctx) {
      authorized(ctx)
      const { db, params, query } = ctx
      return { items: db.prepare(`SELECT m.seq,m.content,m.sent_at sentAt,m.sender FROM practice_labels l
        JOIN team_messages m ON l.seq=m.seq AND l.channel_id=m.channel_id
        WHERE l.channel_id=? AND l.kind=? AND l.seq<? ORDER BY l.seq DESC LIMIT 20`)
        .all(params.channelId, query.kind, query.before ?? Number.MAX_SAFE_INTEGER) }
    },
  })
}

module.exports = (register) => {
  difficulty(register)
  timeline(register)
  collaboration(register)
}
