const { randomUUID } = require('node:crypto')
const { z } = require('zod')

const invoice = z.strictObject({
  id: z.uuid(), due: z.iso.date(), cents: z.int().positive(), issuedAt: z.iso.datetime(),
  state: z.enum(['open','overdue','paid','void']), closedAt: z.iso.datetime().nullable(),
})
const sample = {
  id: '00000000-0000-4000-8000-000000000001', due: '2028-01-01', cents: 12000,
  issuedAt: '2028-01-01T10:00:00.000Z', state: 'open', closedAt: null,
}
const sql = `SELECT i.id,i.due,t.monthly_cents cents,i.issued_at issuedAt,i.closed_at closedAt,
  CASE WHEN i.state='open' AND i.due<date('now') THEN 'overdue' ELSE i.state END state
  FROM pro_invoices i JOIN pro_terms t USING(pro_id,version) WHERE i.pro_id=?`
const admin = { roles: ['admin'], admin: true, tag: 'Administração' }
const path = '/admin/pro-licenses/:proId/invoices'

function routes(register) {
  for (const staff of [true, false]) {
    register({
      ...(staff ? admin : { roles: ['pro'], tag: 'Acesso' }),
      method: 'get', path: staff ? path : '/pro/invoices',
      summary: staff ? 'Consultar faturas de um profissional' : 'Consultar minhas faturas',
      description: 'Mensalidades em centavos de real. Vencimento no fim do dia UTC. Até 50 por página.',
      query: z.strictObject({
        limit: z.coerce.number().int().min(1).max(50).default(20),
        offset: z.coerce.number().int().min(0).max(100000).default(0),
      }),
      output: z.strictObject({ items: z.array(invoice), limit: z.int(), offset: z.int() }),
      sample: { items: [sample], limit: 20, offset: 0 },
      handle(ctx) {
        const { db, params, user, query } = ctx
        const owner = staff ? params.proId : user.id
        ctx.auditResource = owner
        const items = db.prepare(sql + ' ORDER BY i.due DESC,i.id DESC LIMIT ? OFFSET ?')
          .all(owner, query.limit, query.offset)
        return { items, ...query }
      },
    })
  }
  register({
    ...admin, method: 'post', path, summary: 'Emitir fatura individual',
    description: 'Usa a mensalidade da versão ativa. Uma fatura não cancelada por mês de vencimento UTC.',
    body: z.strictObject({ version: z.int().positive(), due: z.iso.date() }),
    example: { version: 2, due: sample.due }, output: invoice, sample,
    handle(ctx) {
      const { db, params: { proId }, body: { version, due }, fail } = ctx
      const terms = db.prepare(`SELECT t.monthly_cents cents,t.checked_at start,t.expires_at end
        FROM pro_terms t JOIN pro_licenses USING(pro_id,version) JOIN licensed_pros USING(pro_id)
        WHERE t.pro_id=? AND t.version=?`).get(proId, version)
      if (!terms || !terms.cents) fail(409, 'CONFLICT', 'Confira o contrato ativo e o valor.')
      if (due < terms.start.slice(0,10) || due > terms.end.slice(0,10))
        fail(400, 'INVALID_INPUT', 'Vencimento fora da vigência.')
      const id = randomUUID()
      const result = db.prepare(`INSERT INTO pro_invoices(id,pro_id,version,due)
        VALUES (?,?,?,?) ON CONFLICT DO NOTHING`).run(id, proId, version, due)
      if (!result.changes) fail(409, 'CONFLICT', 'Já existe fatura no mês.')
      ctx.auditTarget = proId
      return db.prepare(sql + ' AND i.id=?').get(proId, id)
    },
  })
  register({
    ...admin, method: 'patch', path: path + '/:invoiceId', summary: 'Registrar recebimento ou cancelar fatura',
    description: 'Baixa manual após conciliação. Decisão final, sem alteração automática de acesso.',
    body: z.strictObject({ action: z.enum(['paid','void']) }), example: { action: 'paid' },
    output: invoice, sample: { ...sample, state: 'paid', closedAt: sample.issuedAt },
    handle(ctx) {
      const { db, params: { proId, invoiceId }, body: { action }, fail } = ctx
      const result = db.prepare(`UPDATE pro_invoices SET state=?,closed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id=? AND pro_id=? AND state='open'`).run(action, invoiceId, proId)
      if (!result.changes) fail(409, 'CONFLICT', 'Fatura indisponível ou já encerrada.')
      ctx.auditTarget = proId
      return db.prepare(sql + ' AND i.id=?').get(proId, invoiceId)
    },
  })
}
module.exports = { routes }
