const { z } = require('zod')
const path = '/admin/commercial'
const base = { admin: true, roles: ['admin'], tag: 'Comercial' }
const id = z.uuid()
const stage = z.enum(['lead', 'proposal', 'contract', 'renewal', 'closed'])
const amount = z.int().min(0).max(999999999)
const segment = z.enum(['pro', 'institution', 'sponsor'])
const reason = z.enum(['price', 'fit', 'timing', 'other'])
const date = z.iso.date()
const offset = z.coerce.number().int().min(0).max(100000).default(0)
const event = z.strictObject({
  stage,
  amount,
  nextDate: date,
  reason: reason.nullable(),
  version: z.int().positive(),
  changedAt: z.iso.datetime(),
})
const row = event.extend({ id, email: z.email(), segment })
const sample = {
  id: 'ec1b751b-5254-4dc0-841b-99118660c3cb',
  stage: 'lead',
  amount: 0,
  nextDate: '2027-01-05',
  reason: null,
  version: 1,
  changedAt: '2027-01-01T00:00:00.000Z',
  email: 'contato@example.invalid',
  segment: 'pro',
}
const columns = 'h.stage,h.amount,h.next_date nextDate,h.reason,h.version,h.changed_at changedAt'
const latest = ` FROM commercial_cases c JOIN commercial_history h ON h.case_id=c.id AND h.version=(
  SELECT max(version) FROM commercial_history WHERE case_id=c.id)`
const load = `SELECT c.id,c.email,c.segment,${columns}${latest}`
const conflict = (fail) => fail(409, 'CONFLICT', 'Confira o cadastro, a versão e a etapa atual.')
const missing = (fail) => fail(404, 'NOT_FOUND', 'Registro comercial indisponível.')
const allowed = {
  lead: ['lead', 'proposal', 'closed'],
  proposal: ['proposal', 'contract', 'closed'],
  contract: ['renewal', 'closed'],
  renewal: ['renewal', 'closed'],
  closed: ['lead'],
}
const category = z.enum(['hosting', 'team', 'marketing', 'other'])
const cost = z.strictObject({ id, category, paidOn: date, amount: amount.min(1) })
const receipt = z.strictObject({ id })
module.exports = (route) => {
  route({
    ...base,
    path,
    method: 'get',
    summary: 'Consultar negociações por etapa',
    description:
      'Ordenadas pela próxima data de acompanhamento. Valores em centavos de real. Até 20 registros.',
    query: z.strictObject({ offset, stage: stage.optional() }),
    output: z.strictObject({
      items: z.array(row),
      total: z.int(),
      counts: z.array(z.strictObject({ stage, count: z.int() })),
    }),
    sample: { items: [sample], total: 1, counts: [{ stage: 'lead', count: 1 }] },
    handle({ db, query }) {
      const counts = db.prepare('SELECT h.stage,count(*) count' + latest + ' GROUP BY h.stage').all()
      return {
        counts,
        total: counts.reduce((n, r) => n + (!query.stage || r.stage === query.stage ? r.count : 0), 0),
        items: db
          .prepare(load + ' WHERE (? IS NULL OR h.stage=?) ORDER BY h.next_date,c.id LIMIT 20 OFFSET ?')
          .all(query.stage ?? null, query.stage ?? null, query.offset),
      }
    },
  })
  route({
    ...base,
    path,
    method: 'post',
    summary: 'Registrar interesse comercial ou nova etapa',
    description:
      'Versão zero exige contato e segmento. Mudanças exigem a versão atual. Registrar contrato não ativa licenças. Encerramento exige motivo.',
    body: z.union([
      z.strictObject({ id, email: z.email().max(254), segment, version: z.literal(0), nextDate: date }),
      z.strictObject({
        id,
        version: z.int().positive(),
        stage,
        amount,
        nextDate: date,
        reason: reason.nullable(),
      }),
    ]),
    example: { id: sample.id, email: sample.email, segment: 'pro', version: 0, nextDate: sample.nextDate },
    output: row,
    sample,
    handle(ctx) {
      const { db, body: b, fail, user } = ctx
      const existing = db.prepare(load + ' WHERE c.id=?').get(b.id)
      const next = b.version === 0 ? 'lead' : b.stage
      const cents = b.version === 0 ? 0 : b.amount
      const why = b.version === 0 ? null : b.reason
      if (b.version === 0) {
        if (
          !db
            .prepare('INSERT INTO commercial_cases VALUES (?,?,?) ON CONFLICT DO NOTHING')
            .run(b.id, b.email.toLowerCase(), b.segment).changes
        )
          conflict(fail)
      } else {
        if (!existing) missing(fail)
        if (existing.version !== b.version || !allowed[existing.stage].includes(next)) conflict(fail)
        if (
          (next === 'closed') !== (why !== null) ||
          (next === 'lead' && cents !== 0) ||
          (next === 'closed' && cents !== existing.amount)
        )
          fail(400, 'INVALID_INPUT', 'Confira motivo e valor da etapa.')
        if (next === 'renewal' && b.nextDate <= existing.nextDate) conflict(fail)
      }
      db.prepare(
        'INSERT INTO commercial_history(case_id,version,stage,amount,next_date,reason,admin_id) VALUES(?,?,?,?,?,?,?)',
      ).run(b.id, b.version + 1, next, cents, b.nextDate, why, user.id)
      ctx.auditAction = next
      return db.prepare(load + ' WHERE c.id=?').get(b.id)
    },
  })
  route({
    ...base,
    path: path + '/:id/history',
    method: 'get',
    summary: 'Histórico da negociação',
    description: 'Versões em ordem decrescente, 20 por página.',
    query: z.strictObject({ offset }),
    output: z.strictObject({ items: z.array(event) }),
    sample: { items: [] },
    handle(ctx) {
      const { db, params, query, fail } = ctx
      ctx.auditResource = params.id
      if (!db.prepare('SELECT 1 FROM commercial_cases WHERE id=?').get(params.id)) missing(fail)
      return {
        items: db
          .prepare(
            'SELECT ' +
              columns +
              ' FROM commercial_history h WHERE case_id=? ORDER BY version DESC LIMIT 20 OFFSET ?',
          )
          .all(params.id, query.offset),
      }
    },
  })
  route({
    ...base,
    path: path + '/costs',
    method: 'get',
    summary: 'Custos e recebimentos PRO do mês',
    description:
      'Mês civil UTC. Recebimentos manuais usam o valor líquido da vigência faturada. Até 20 custos por página.',
    query: z.strictObject({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), offset }),
    output: z.strictObject({
      items: z.array(cost.extend({ voided: z.boolean() })),
      expenses: z.int(),
      received: z.int(),
    }),
    sample: { items: [], expenses: 0, received: 0 },
    handle({ db, query }) {
      const start = query.month + '-01'
      const filter = " WHERE paid_on>=? AND paid_on<date(?,'+1 month')"
      return {
        items: db
          .prepare(
            'SELECT id,category,paid_on paidOn,amount,voided_by IS NOT NULL voided FROM commercial_costs' +
              filter +
              ' ORDER BY paid_on DESC,id LIMIT 20 OFFSET ?',
          )
          .all(start, start, query.offset)
          .map((r) => ({ ...r, voided: Boolean(r.voided) })),
        expenses: db
          .prepare(
            'SELECT coalesce(sum(amount),0) n FROM commercial_costs' + filter + ' AND voided_by IS NULL',
          )
          .get(start, start).n,
        received: db
          .prepare(
            "SELECT coalesce(sum(t.monthly_cents),0) n FROM pro_invoices i JOIN pro_terms t USING(pro_id,version) WHERE i.state='paid' AND substr(i.closed_at,1,7)=?",
          )
          .get(query.month).n,
      }
    },
  })
  route({
    ...base,
    path: path + '/costs',
    method: 'post',
    summary: 'Registrar custo ou estorno',
    description:
      'Centavos de real. Reenvio com o mesmo UUID não duplica o custo. Estorno conserva o registro.',
    body: z.union([cost, z.strictObject({ id, void: z.literal(true) })]),
    example: { id: sample.id, amount: 2500, paidOn: sample.nextDate, category: 'hosting' },
    output: receipt,
    sample: { id: sample.id },
    handle(ctx) {
      const { db, body: b, user, fail } = ctx
      if (b.void) {
        if (
          !db
            .prepare('UPDATE commercial_costs SET voided_by=? WHERE id=? AND voided_by IS NULL')
            .run(user.id, b.id).changes
        )
          conflict(fail)
        ctx.auditAction = 'void'
      } else {
        const saved = db
          .prepare(
            'INSERT INTO commercial_costs(id,category,paid_on,amount,admin_id) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING',
          )
          .run(b.id, b.category, b.paidOn, b.amount, user.id)
        if (
          !saved.changes &&
          !db
            .prepare(
              'SELECT 1 FROM commercial_costs WHERE id=? AND category=? AND paid_on=? AND amount=? AND voided_by IS NULL',
            )
            .get(b.id, b.category, b.paidOn, b.amount)
        )
          conflict(fail)
        ctx.auditAction = saved.changes ? 'expense' : 'replay'
      }
      return { id: b.id }
    },
  })
}
