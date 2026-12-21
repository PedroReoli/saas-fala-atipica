const { z } = require('zod')
const path = '/children/:childId/followup'
const date = z.iso.datetime()
const count = z.int().nonnegative()
const entry = z.strictObject({ at: date, label: z.string() })
const waiting = z.strictObject({ waiting: z.boolean() })
const summary = z.strictObject({
  since: date,
  previous: date.nullable(),
  games: count,
  messages: count,
  activities: count,
  correct: count,
  absences: count,
  waiting: z.boolean(),
  events: z.array(entry).max(30),
})
const query = z.strictObject({ offset: z.coerce.number().int().min(0).max(100000).default(0) })
const timeline = `WITH scope(child,pro) AS (VALUES (?,?))
 SELECT starts_at at,COALESCE(CASE WHEN m.appointment_id IS NOT NULL THEN 'Falta registrada' END,
 CASE a.state WHEN 'planned' THEN 'Atendimento agendado' WHEN 'started' THEN 'Atendimento iniciado'
 WHEN 'finished' THEN 'Atendimento concluído' ELSE 'Atendimento cancelado' END) label,a.id ref
 FROM appointments a JOIN scope s ON a.child_id=s.child AND a.pro_id=s.pro
 LEFT JOIN appointment_absences m ON m.appointment_id=a.id
 UNION ALL SELECT played_at,'Jogo · '||game,id FROM attempts JOIN scope ON child_id=child
 UNION ALL SELECT answered_at,'Oficina · '||json_extract(config,'$.skill'),r.id
 FROM studio_answers r JOIN studio_tasks t ON r.task_id=t.id JOIN scope ON t.child_id=child AND t.pro_id=pro
 UNION ALL SELECT created_at,'Mensagem da família',id FROM family_messages
 JOIN scope ON child_id=child AND recipient_id=pro WHERE closed=0
 UNION ALL SELECT updated_at,'Relatório atualizado',r.id FROM clinical_reports r JOIN appointments a
 ON a.id=r.appointment_id JOIN scope ON a.child_id=child AND a.pro_id=pro
 UNION ALL SELECT n.created_at,'Nota privada · versão '||n.version,n.appointment_id||':'||n.version
 FROM clinical_notes n JOIN appointments a ON a.id=n.appointment_id JOIN scope ON a.child_id=child AND a.pro_id=pro
 UNION ALL SELECT updated_at,'Objetivo '||slot||' atualizado',slot FROM care_goals JOIN scope ON child_id=child AND pro_id=pro`
module.exports = (register) => {
  const route = (spec) => register({ roles: ['pro'], tag: 'Acompanhamento', path, ...spec })
  route({
    method: 'get',
    query,
    summary: 'Preparar consulta e ler linha do tempo',
    description:
      'Histórico por data decrescente até agora. Contagens desde o último atendimento concluído ou 30 dias. Inclui apenas mensagens recebidas e registros profissionais próprios.',
    output: summary,
    sample: {
      since: '2026-12-01T00:00:00.000Z',
      previous: null,
      games: 0,
      messages: 0,
      activities: 0,
      correct: 0,
      absences: 0,
      waiting: false,
      events: [],
    },
    handle({ db, user, params, query }) {
      const now = new Date().toISOString(),
        child = params.childId,
        pro = user.id
      const previous = db
        .prepare(
          "SELECT max(ends_at) prev FROM appointments WHERE child_id=? AND pro_id=? AND state='finished' AND ends_at<=?",
        )
        .get(child, pro, now).prev
      const since = previous ?? new Date(Date.parse(now) - 30 * 86400000).toISOString()
      const events = db
        .prepare(
          'SELECT at,label FROM (' + timeline + ') WHERE at<=? ORDER BY at DESC,label,ref LIMIT 30 OFFSET ?',
        )
        .all(child, pro, now, query.offset)
      const games = db
        .prepare('SELECT count(*) n FROM attempts WHERE child_id=? AND played_at>? AND played_at<=?')
        .get(child, since, now).n
      const messages = db
        .prepare(
          'SELECT count(*) n FROM family_messages WHERE child_id=? AND recipient_id=? AND closed=0 AND created_at>? AND created_at<=?',
        )
        .get(child, pro, since, now).n
      const answers = db
        .prepare(
          'SELECT count(*) activities,coalesce(sum(correct),0) correct FROM studio_answers r JOIN studio_tasks t ON r.task_id=t.id WHERE child_id=? AND pro_id=? AND answered_at>? AND answered_at<=?',
        )
        .get(child, pro, since, now)
      const absences = db
        .prepare(
          'SELECT count(*) n FROM appointment_absences m JOIN appointments a ON m.appointment_id=a.id WHERE child_id=? AND pro_id=? AND starts_at>? AND starts_at<=?',
        )
        .get(child, pro, since, now).n
      return {
        previous,
        since,
        events,
        games,
        messages,
        absences,
        ...answers,
        waiting: !!db.prepare('SELECT 1 FROM waiting_patients WHERE child_id=? AND pro_id=?').get(child, pro),
      }
    },
  })
  route({
    method: 'get',
    path: '/waiting',
    query,
    summary: 'Listar pacientes aguardando horário',
    description: 'Ordem de entrada na lista do profissional. Até 30 vínculos ativos por página.',
    sample: { items: [] },
    output: z.strictObject({
      items: z.array(z.strictObject({ id: z.string(), name: z.string(), since: date })).max(30),
    }),
    handle({ db, user, query }) {
      return {
        items: db
          .prepare(
            `SELECT c.id,c.name,w.waiting_since since FROM waiting_patients w JOIN care_links l ON l.child_id=w.child_id AND l.user_id=w.pro_id
 JOIN children c ON c.id=w.child_id WHERE w.pro_id=? ORDER BY w.waiting_since,c.id LIMIT 30 OFFSET ?`,
          )
          .all(user.id, query.offset),
      }
    },
  })
  route({
    method: 'post',
    path: path + '/waiting',
    summary: 'Alterar lista de espera',
    description: 'Entrada ou saída manual para a própria agenda. Repetição preserva a posição.',
    body: waiting,
    example: { waiting: true },
    output: waiting,
    sample: { waiting: true },
    handle(ctx) {
      const { db, params, user, body } = ctx
      ctx.auditAction = body.waiting ? 'join' : 'leave'
      db.prepare(
        body.waiting
          ? 'INSERT INTO waiting_patients(pro_id,child_id) VALUES(?,?) ON CONFLICT DO NOTHING'
          : 'DELETE FROM waiting_patients WHERE pro_id=? AND child_id=?',
      ).run(user.id, params.childId)
      return body
    },
  })
  route({
    method: 'post',
    path: path + '/:appointmentId/absence',
    summary: 'Registrar falta',
    description:
      'Somente após o término previsto. O horário aparece cancelado na agenda compartilhada. A falta é visível apenas ao profissional.',
    body: z.strictObject({ version: z.int().positive() }),
    example: { version: 1 },
    output: z.strictObject({ marked: z.literal(true) }),
    sample: { marked: true },
    handle({ db, user, params, body, fail }) {
      const row = db
        .prepare('SELECT * FROM appointments WHERE child_id=? AND pro_id=? AND id=?')
        .get(params.childId, user.id, params.appointmentId)
      if (!row) fail(404, 'NOT_FOUND', 'Atendimento indisponível.')
      if (row.state !== 'planned' || row.version !== body.version || Date.parse(row.ends_at) > Date.now())
        fail(409, 'CONFLICT', 'Confira o horário e atualize a agenda.')
      db.prepare("UPDATE appointments SET state='cancelled',version=version+1 WHERE id=?").run(row.id)
      db.prepare('INSERT INTO appointment_absences(appointment_id) VALUES(?)').run(row.id)
      return { marked: true }
    },
  })
}
