const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const id = z.string().min(1).max(128)
const version = z.int().positive()
const utc = z.iso.datetime()
const text = max => z.string().trim().min(1).max(max).regex(/^[^\x00]*$/)
const pagination = {
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
}
const page = z.strictObject(pagination)
const list = schema => z.strictObject({ items: z.array(schema).max(50), limit: z.int(), offset: z.int() })
const result = (items, { limit, offset }) => ({ items, limit, offset })
const missing = fail => fail(404, 'NOT_FOUND', 'Registro indisponível para esta conta.')
const conflict = fail => fail(409, 'CONFLICT', 'O registro mudou ou a ação não está disponível. Recarregue os dados.')
const now = () => new Date().toISOString()
const prefix = '/children/:childId'
const both = ['pro', 'tutor']
const pro = ['pro']
const sampleTime = '2027-01-12T14:00:00.000Z'
const sampleId = '01c6fbfc-5d00-4cef-a849-20d735fc8511'

const schedule = { startsAt: z.iso.datetime({ offset: true }), durationMinutes: z.int().min(5).max(240) }
const appointment = z.strictObject({
  id, childId: id, proId: id, startsAt: utc, endsAt: utc,
  durationMinutes: schedule.durationMinutes, confirmed: z.boolean(),
  state: z.enum(['planned', 'started', 'finished', 'cancelled']), version,
})
const sampleAppointment = {
  id: sampleId, childId: 'child-1', proId: 'pro-1', startsAt: sampleTime, endsAt: '2027-01-12T14:30:00.000Z',
  durationMinutes: 30, confirmed: false, state: 'planned', version: 1,
}
const appointmentColumns = `a.id, a.child_id childId, a.pro_id proId, a.starts_at startsAt,
  a.ends_at endsAt, a.duration_minutes durationMinutes, a.state, a.version, a.confirmed_by IS NOT NULL confirmed`
const linked = ` JOIN care_links p ON p.child_id=a.child_id AND p.user_id=a.pro_id AND p.revoked_at IS NULL
  JOIN care_links viewer ON viewer.child_id=a.child_id AND viewer.user_id=? AND viewer.revoked_at IS NULL`
const visible = row => ({ ...row, confirmed: Boolean(row.confirmed) })

function lookup({ db, params, user, fail }, appointmentId = params.appointmentId) {
  const row = db.prepare(`SELECT ${appointmentColumns} FROM appointments a ${linked}
    WHERE a.child_id=? AND a.id=? AND (?='tutor' OR a.pro_id=?)`)
    .get(user.id, params.childId, appointmentId, user.role, user.id)
  if (!row) missing(fail)
  return visible(row)
}

function slot({ db, params, user, body, fail }, excludeId = '') {
  const time = Date.parse(body.startsAt)
  if (!Number.isFinite(time)) fail(400, 'INVALID_TIME', 'Informe data, horário e fuso válidos.')
  const start = new Date(time).toISOString()
  const end = new Date(time + body.durationMinutes * 60000).toISOString()
  const overlap = db.prepare(`SELECT 1 FROM appointments
    WHERE (pro_id=? OR child_id=?) AND id<>? AND state<>'cancelled'
      AND starts_at<? AND ends_at>? LIMIT 1`)
    .get(user.id, params.childId, excludeId, end, start)
  if (overlap) fail(409, 'SCHEDULE_CONFLICT', 'Horário ocupado. Escolha outro intervalo.')
  return [start, end, body.durationMinutes]
}

function appointments(route) {
  for (const path of ['/appointments', prefix + '/appointments']) {
    route({
      method: 'get', path, roles: both, summary: path.startsWith('/children') ? 'Consultar a agenda da criança' : 'Consultar a agenda da conta',
      description: 'Da data mais antiga à mais recente. Filtro from inclui inícios a partir do instante indicado. Profissionais veem apenas seus atendimentos.',
      query: z.strictObject({ ...pagination, from: schedule.startsAt.optional(), state: appointment.shape.state.optional() }),
      output: list(appointment), sample: result([sampleAppointment], { limit: 20, offset: 0 }),
      handle({ db, user, params, query }) {
        const rows = db.prepare(`SELECT ${appointmentColumns} FROM appointments a ${linked}
          WHERE (?='tutor' OR a.pro_id=?) AND a.child_id=coalesce(?,a.child_id)
            AND a.starts_at>=? AND a.state=coalesce(?,a.state)
          ORDER BY a.starts_at, a.id LIMIT ? OFFSET ?`).all(user.id, user.role, user.id, params.childId ?? null,
          query.from ? new Date(query.from).toISOString() : '', query.state ?? null, query.limit, query.offset)
        return result(rows.map(visible), query)
      },
    })
  }
  route({
    method: 'post', path: prefix + '/appointments', roles: pro, summary: 'Agendar atendimento',
    description: 'Duração em minutos. Normaliza o fuso para UTC. Sobreposição da criança ou do profissional retorna 409.',
    body: z.strictObject(schedule), example: { startsAt: sampleTime, durationMinutes: 30 },
    output: appointment, sample: sampleAppointment,
    handle(ctx) {
      const appointmentId = randomUUID()
      ctx.db.prepare(`INSERT INTO appointments(id,child_id,pro_id,starts_at,ends_at,duration_minutes)
        VALUES(?,?,?,?,?,?)`).run(appointmentId, ctx.params.childId, ctx.user.id, ...slot(ctx))
      return lookup(ctx, appointmentId)
    },
  })
  route({
    method: 'post', path: prefix + '/appointments/series', roles: pro, summary: 'Criar série de atendimentos',
    description: 'De 2 a 12 horários em ordem crescente, no fuso enviado. Qualquer conflito reverte a série inteira.',
    body: z.strictObject({ slots: z.array(z.strictObject(schedule)).min(2).max(12) }),
    example: { slots: [{ startsAt:sampleTime,durationMinutes:30 }, {startsAt:'2027-01-19T14:00:00.000Z',durationMinutes:30}] },
    output: z.strictObject({count:z.int().min(2).max(12)}), sample:{count:2},
    handle(ctx) {
      let previous = ''
      for (const body of ctx.body.slots) {
        const interval = slot({...ctx,body})
        if (interval[0] <= previous) ctx.fail(400,'INVALID_INPUT','Envie os horários em ordem crescente.')
        previous = interval[0]
        ctx.db.prepare('INSERT INTO appointments(id,child_id,pro_id,starts_at,ends_at,duration_minutes) VALUES(?,?,?,?,?,?)')
          .run(randomUUID(),ctx.params.childId,ctx.user.id,...interval)
      }
      return {count:ctx.body.slots.length}
    },
  })
  const path = prefix + '/appointments/:appointmentId'
  route({
    method: 'get', path, roles: both, summary: 'Abrir atendimento',
    description: 'Retorna horários e estado sem anotações privadas.', output: appointment, sample: sampleAppointment,
    handle: lookup,
  })
  route({
    method: 'patch', path, roles: both, summary: 'Confirmar, reagendar ou registrar o andamento',
    description: 'Responsável confirma. Profissional reagenda, cancela ou inicia se planejado e conclui se iniciado. Reagendar remove a confirmação. Versão desatualizada retorna 409.',
    body: z.union([
      z.strictObject({ version, action: z.enum(['confirm', 'cancel', 'start', 'finish']) }),
      z.strictObject({ version, action: z.literal('reschedule'), ...schedule }),
    ]),
    example: { version: 1, action: 'confirm' }, output: appointment, sample: { ...sampleAppointment, confirmed: true, version: 2 },
    handle(ctx) {
      const { db, body, user, fail } = ctx
      const current = lookup(ctx)
      const { action } = body
      if ((action === 'confirm') !== (user.role === 'tutor')) fail(403, 'FORBIDDEN', 'Ação indisponível para este perfil.')
      if (current.version !== body.version || current.state !== (action === 'finish' ? 'started' : 'planned')) conflict(fail)
      const args = [current.id, body.version]
      let change
      if (action === 'confirm') {
        if (current.confirmed) conflict(fail)
        change = db.prepare('UPDATE appointments SET confirmed_by=?, version=version+1 WHERE id=? AND version=?')
          .run(user.id, ...args)
      } else if (action === 'reschedule') {
        change = db.prepare(`UPDATE appointments SET starts_at=?, ends_at=?, duration_minutes=?, confirmed_by=NULL,
          version=version+1 WHERE id=? AND version=?`).run(...slot(ctx, current.id), ...args)
      } else {
        const next = { start: 'started', finish: 'finished', cancel: 'cancelled' }
        change = db.prepare('UPDATE appointments SET state=?, version=version+1 WHERE id=? AND version=?')
          .run(next[action], ...args)
      }
      if (!change.changes) conflict(fail)
      return lookup(ctx)
    },
  })
}

const revision = { version, reason: text(300).nullable(), authorId: id, createdAt: utc }
const note = z.strictObject({ ...revision, appointmentId: id, text: text(8000) })
const sampleNote = { version: 1, appointmentId: sampleId, reason: null, authorId: 'pro-1', createdAt: sampleTime, text: 'Registro sintético.' }

function notes(route) {
  const path = prefix + '/appointments/:appointmentId/notes'
  route({
    method: 'get', path, roles: pro, summary: 'Consultar versões da anotação privada',
    description: 'Somente o profissional do atendimento. Versão mais recente primeiro.',
    query: page, output: list(note), sample: result([sampleNote], { limit: 20, offset: 0 }),
    handle(ctx) {
      const { db, query } = ctx
      const current = lookup(ctx)
      return result(db.prepare(`SELECT appointment_id appointmentId, version, text, reason, author_id authorId,
        created_at createdAt FROM clinical_notes WHERE appointment_id=? ORDER BY version DESC LIMIT ? OFFSET ?`)
        .all(current.id, query.limit, query.offset), query)
    },
  })
  route({
    method: 'post', path, roles: pro, summary: 'Registrar ou corrigir anotação privada',
    description: 'Atendimento iniciado ou concluído. Informe versão zero na criação. Correções exigem versão atual e motivo e preservam versões anteriores.',
    body: z.union([
      z.strictObject({ version: z.literal(0), text: text(8000) }),
      z.strictObject({ version, text: text(8000), reason: text(300) }),
    ]),
    example: { version: 0, text: sampleNote.text }, output: note, sample: sampleNote,
    handle(ctx) {
      const { db, body, user, fail } = ctx
      const current = lookup(ctx)
      if (!['started', 'finished'].includes(current.state)) conflict(fail)
      const row = db.prepare(`INSERT INTO clinical_notes(appointment_id,version,text,reason,author_id,created_at)
        SELECT ?,?,?, ?,?,? WHERE ?=(SELECT coalesce(max(version),0) FROM clinical_notes WHERE appointment_id=?)
        RETURNING appointment_id appointmentId, version, text, reason, author_id authorId, created_at createdAt`)
        .get(current.id, body.version + 1, body.text, body.reason ?? null, user.id, now(), body.version, current.id)
      if (!row) conflict(fail)
      return row
    },
  })
}

const content = { summary: text(4000), guidance: text(2000).optional() }
const report = z.strictObject({
  id, appointmentId: id, childId: id, proId: id, tutorId: id.nullable(), version,
  summary: content.summary, guidance: text(2000).nullable(), updatedAt: utc,
})
const sampleReport = {
  id: '206cccd3-5bce-4945-a23c-e7e97468ab39', appointmentId: sampleId, childId: 'child-1',
  proId: 'pro-1', tutorId: null, version: 1, summary: 'Encontro de exemplo.', guidance: null, updatedAt: sampleTime,
}
const reportSelect = `SELECT r.id, r.appointment_id appointmentId, a.child_id childId, a.pro_id proId,
  r.version, r.tutor_id tutorId, r.updated_at updatedAt, v.summary, v.guidance
  FROM clinical_reports r JOIN appointments a ON a.id=r.appointment_id ${linked}
  JOIN report_revisions v ON v.report_id=r.id
    AND v.version=(SELECT max(version) FROM report_revisions WHERE report_id=r.id)
  WHERE ((?='pro' AND a.pro_id=?) OR (?='tutor' AND r.tutor_id=?)) AND a.child_id=coalesce(?,a.child_id)`
const scope = ({ user, params }) => [user.id, user.role, user.id, user.role, user.id, params.childId ?? null]

function readReport(ctx, reportId = ctx.params.reportId) {
  const row = ctx.db.prepare(reportSelect + ' AND r.id=?').get(...scope(ctx), reportId)
  if (!row) missing(ctx.fail)
  return row
}

function recipient({ db, params, fail }, userId, role) {
  if (!db.prepare(`SELECT 1 FROM users u JOIN care_links l ON l.user_id=u.id
    WHERE u.id=? AND u.role=? AND l.child_id=? AND l.revoked_at IS NULL`).get(userId, role, params.childId)) missing(fail)
  return userId
}

function writeContent({ db, user, body }, reportId, next, date) {
  db.prepare(`INSERT INTO report_revisions(report_id,version,summary,guidance,reason,author_id,created_at)
    VALUES(?,?,?,?,?,?,?)`).run(reportId, next, body.summary, body.guidance ?? null, body.reason ?? null, user.id, date)
}

function reports(route) {
  const detail = prefix + '/reports/:reportId'
  for (const path of ['/reports', prefix + '/reports']) {
    route({
      method: 'get', path, roles: both, summary: path.startsWith('/children') ? 'Listar relatórios da criança' : 'Listar relatórios da conta',
      description: 'Última atualização primeiro. Profissionais recebem seus relatórios. Responsáveis recebem somente resumos liberados para sua conta.',
      query: page, output: list(report), sample: result([sampleReport], { limit: 20, offset: 0 }),
      handle(ctx) {
        const { query, db } = ctx
        return result(db.prepare(reportSelect + ' ORDER BY r.updated_at DESC, r.id LIMIT ? OFFSET ?')
          .all(...scope(ctx), query.limit, query.offset), query)
      },
    })
  }
  route({
    method: 'get', path: detail, roles: both, summary: 'Ler relatório autorizado',
    description: 'Somente a versão atual. Compartilhamento revogado ou destinatário diferente retorna 404.',
    output: report, sample: sampleReport, handle: readReport,
  })
  route({
    method: 'get', path: detail + '/revisions', roles: pro, summary: 'Consultar retificações do relatório',
    description: 'Histórico exclusivo do autor. A versão do conteúdo muda nas correções. Compartilhar e revogar alteram apenas a versão do relatório.',
    query: page, output: list(z.strictObject({ ...revision, summary: content.summary, guidance: text(2000).nullable() })),
    sample: result([{ version: 1, reason: null, authorId: 'pro-1', createdAt: sampleTime, summary: sampleReport.summary, guidance: null }], { limit: 20, offset: 0 }),
    handle(ctx) {
      const { db, query } = ctx
      const current = readReport(ctx)
      return result(db.prepare(`SELECT version, reason, author_id authorId, created_at createdAt, summary, guidance
        FROM report_revisions WHERE report_id=? ORDER BY version DESC LIMIT ? OFFSET ?`)
        .all(current.id, query.limit, query.offset), query)
    },
  })
  route({
    method: 'post', path: prefix + '/reports', roles: pro, summary: 'Criar resumo de atendimento concluído',
    description: 'Um relatório por atendimento. Opcionalmente libera o resumo e a orientação para um responsável ativo. Não inclui notas privadas.',
    body: z.strictObject({ appointmentId: id, ...content, tutorId: id.optional() }),
    example: { appointmentId: sampleId, summary: sampleReport.summary }, output: report, sample: sampleReport,
    handle(ctx) {
      const { db, body, fail } = ctx
      const current = lookup(ctx, body.appointmentId)
      if (current.state !== 'finished') conflict(fail)
      const tutor = body.tutorId ? recipient(ctx, body.tutorId, 'tutor') : null
      const reportId = randomUUID()
      const date = now()
      const inserted = db.prepare(`INSERT INTO clinical_reports(id,appointment_id,tutor_id,updated_at)
        VALUES(?,?,?,?) ON CONFLICT(appointment_id) DO NOTHING`).run(reportId, current.id, tutor, date)
      if (!inserted.changes) conflict(fail)
      writeContent(ctx, reportId, 1, date)
      return readReport(ctx, reportId)
    },
  })
  route({
    method: 'patch', path: detail, roles: pro, summary: 'Corrigir, compartilhar ou revogar relatório',
    description: 'Compartilhar substitui o destinatário. Corrigir substitui resumo e orientação, registra motivo e exige nova liberação. Versão antiga retorna 409.',
    body: z.union([
      z.strictObject({ version, action: z.literal('share'), tutorId: id }),
      z.strictObject({ version, action: z.literal('revoke') }),
      z.strictObject({ version, action: z.literal('correct'), reason: text(300), ...content }),
    ]),
    example: { version: 1, action: 'share', tutorId: 'tutor-1' },
    output: report, sample: { ...sampleReport, version: 2, tutorId: 'tutor-1' },
    handle(ctx) {
      const { db, body, fail } = ctx
      const current = readReport(ctx)
      if (current.version !== body.version) conflict(fail)
      const tutor = body.action === 'share' ? recipient(ctx, body.tutorId, 'tutor') : null
      if (body.action !== 'correct' && tutor === current.tutorId) conflict(fail)
      ctx.auditTarget = tutor ?? current.tutorId
      const date = now()
      const update = db.prepare(`UPDATE clinical_reports SET tutor_id=?, updated_at=?, version=version+1
        WHERE id=? AND version=?`).run(tutor, date, current.id, current.version)
      if (!update.changes) conflict(fail)
      if (body.action === 'correct') writeContent(ctx, current.id, current.version + 1, date)
      return readReport(ctx)
    },
  })
}

const messageInput = { recipientId: id, requestId: z.uuid(), text: text(2000) }
const message = z.strictObject({ id, senderId: id, createdAt: utc, ...messageInput })
const sampleMessage = { id: sampleReport.id, senderId: 'tutor-1', createdAt: sampleTime,
  recipientId: 'pro-1', requestId: sampleId, text: 'Podemos repetir a atividade?' }
const messageSelect = `SELECT id, sender_id senderId, recipient_id recipientId, request_id requestId,
  text, created_at createdAt FROM family_messages WHERE closed=0 AND child_id=?`
const otherRole = user => user.role === 'pro' ? 'tutor' : 'pro'

function communication(route) {
  route({
    method: 'get', path: prefix + '/contacts', roles: both, summary: 'Escolher destinatário vinculado',
    description: 'Responsáveis encontram profissionais da criança e vice-versa. Ordem alfabética, sem e-mail ou telefone.',
    query: page, output: list(z.strictObject({ id, name: z.string().max(120) })),
    sample: result([{ id: 'pro-1', name: 'Perfil pro-1' }], { limit: 20, offset: 0 }),
    handle({ db, params, user, query }) {
      return result(db.prepare(`SELECT u.id, u.name FROM users u JOIN care_links l ON l.user_id=u.id
        WHERE l.child_id=? AND u.role=? AND l.revoked_at IS NULL ORDER BY u.name,u.id LIMIT ? OFFSET ?`)
        .all(params.childId, otherRole(user), query.limit, query.offset), query)
    },
  })
  const path = prefix + '/messages'
  route({
    method: 'get', path, roles: both, summary: 'Ler observações e orientações',
    description: 'Mensagens enviadas ou recebidas nesta criança, recentes primeiro. Revogar um vínculo fecha as comunicações anteriores.',
    query: page, output: list(message), sample: result([sampleMessage], { limit: 20, offset: 0 }),
    handle({ db, params, user, query }) {
      return result(db.prepare(messageSelect + ' AND ? IN (sender_id,recipient_id) ORDER BY created_at DESC,id LIMIT ? OFFSET ?')
        .all(params.childId, user.id, query.limit, query.offset), query)
    },
  })
  route({
    method: 'post', path, roles: both, summary: 'Enviar observação ou orientação',
    description: 'Escolha um contato ativo da criança. Reenvio com o mesmo requestId e conteúdo retorna a mensagem original. Dados diferentes retornam 409.',
    body: z.strictObject(messageInput), example: { recipientId: 'pro-1', requestId: sampleId, text: sampleMessage.text },
    output: message, sample: sampleMessage,
    handle(ctx) {
      const { db, user, body, params, fail } = ctx
      recipient(ctx, body.recipientId, otherRole(user))
      db.prepare(`INSERT INTO family_messages(id,request_id,child_id,sender_id,recipient_id,text,created_at)
        VALUES(?,?,?,?,?,?,?) ON CONFLICT(sender_id,request_id) DO NOTHING`)
        .run(randomUUID(), body.requestId, params.childId, user.id, body.recipientId, body.text, now())
      const row = db.prepare(messageSelect + ' AND sender_id=? AND request_id=?').get(params.childId, user.id, body.requestId)
      if (!row || row.recipientId !== body.recipientId || row.text !== body.text) conflict(fail)
      return row
    },
  })
}

module.exports = function clinical(route) {
  const register = definition => route({ tag: 'Atendimento', ...definition })
  appointments(register)
  notes(register)
  reports(register)
  communication(register)
}
