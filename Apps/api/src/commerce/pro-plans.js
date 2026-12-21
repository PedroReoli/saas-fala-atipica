const { z } = require('zod')

const base = {
  label: z.string().trim().min(2).max(50).regex(/^[\p{L}\p{N} ._-]+$/u),
  childLimit: z.int().min(1).max(10000),
}
const plan = z.union([
  z.strictObject({ ...base, kind: z.enum(['standard', 'trial']) }),
  z.strictObject({
    ...base, kind: z.literal('coupon'),
    coupon: z.string().regex(/^[A-Z0-9_-]{3,32}$/),
    discountCents: z.int().min(1).max(999999999),
  }),
])
const usage = '(SELECT count(*) FROM links WHERE user_id=u.id AND revoked_at IS NULL)'
const fields = `, ${usage} linkedChildren, p.label, p.child_limit childLimit,
  p.kind,p.coupon,p.discount_cents discountCents`

function withPlan({ label, childLimit, kind, coupon, discountCents, ...row }) {
  return { ...row, plan: kind ? { label, childLimit, kind, ...(coupon && { coupon, discountCents }) } : null }
}

function savePlan({ db, body, fail }, proId) {
  const { plan } = body
  if (!plan) {
    if (plan === undefined && db.prepare('SELECT 1 FROM pro_plans WHERE pro_id=?').get(proId))
      fail(409, 'PLAN_REQUIRED', 'Confirme as condições comerciais antes de renovar.')
    return
  }
  const linked = db.prepare('SELECT count(*) n FROM links WHERE user_id=? AND revoked_at IS NULL').get(proId)
  if (linked.n > plan.childLimit)
    fail(409, 'PLAN_LIMIT', 'O plano precisa atender todos os vínculos atuais.')
  const result = db.prepare(`INSERT INTO pro_plans(pro_id,version,label,child_limit,kind,coupon,discount_cents)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`).run(proId, body.version + 1, plan.label,
      plan.childLimit, plan.kind, plan.coupon ?? null, plan.discountCents ?? 0)
  if (!result.changes) fail(409, 'OFFER_USED', 'Teste ou cupom já utilizado nesta conta.')
}

// A mesma transação protege a criação, o convite e a transferência.
function checkCapacity(db, proId, fail) {
  if (db.prepare(`SELECT 1 FROM pro_plans JOIN pro_licenses USING(pro_id,version)
    WHERE pro_id=? AND child_limit <= (SELECT count(*) FROM links WHERE user_id=? AND revoked_at IS NULL)`)
    .get(proId, proId)) fail(409, 'PLAN_LIMIT', 'Limite de crianças do plano atingido.')
}

module.exports = { plan, fields, withPlan, savePlan, checkCapacity }
