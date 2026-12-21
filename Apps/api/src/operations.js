const { z } = require('zod')
const count = z.int().nonnegative()
const output = z.strictObject({
  retention: z.strictObject({ initial: count, lost: count }).nullable(),
  applicants: count,
  approved: count,
  freePros: count,
  openCases: count,
  activePros: count,
  pendingPros: count,
  renewing: count,
  monthlyCents: count,
  overdueCents: count,
  paidMonthCents: count,
  privacyWaiting: count,
  loginFailures: count,
  count,
  serverErrors: count,
  limited: count,
  p95Ms: count.nullable(),
})

// Coorte no primeiro instante do mês UTC. Uma reativação antes da consulta recupera a licença.
function retention(db, now = new Date()) {
  const start = now.toISOString().slice(0, 7) + '-01T00:00:00.000Z'
  const since = db.prepare('SELECT applied_at FROM schema_migrations WHERE version=21').get()
  if (!since || since.applied_at.slice(0, 7) >= start.slice(0, 7)) return null
  return db
    .prepare(
      `
    WITH base AS (
      SELECT e.pro_id FROM pro_license_events e
      WHERE e.valid_until>$start AND e.id=(
        SELECT id FROM pro_license_events
        WHERE pro_id=e.pro_id AND recorded_at<$start ORDER BY recorded_at DESC,id DESC LIMIT 1
      )
    )
    SELECT count(*) initial, count(*) FILTER (WHERE l.expires_at IS NULL OR l.expires_at<=$now) lost
    FROM base LEFT JOIN pro_licenses l USING(pro_id)
  `,
    )
    .get({ $start: start, $now: now.toISOString() })
}

function summary(db) {
  return db
    .prepare(
      `
    WITH current_pro AS (
      SELECT t.monthly_cents, p.expires_at FROM licensed_pros a
      JOIN pro_licenses p USING(pro_id) JOIN pro_terms t USING(pro_id,version)
    ), current_org AS (
      SELECT monthly_cents, expires_at FROM commercial_licenses
      WHERE status='active' AND expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')
    ), subscriptions AS (
      SELECT * FROM current_pro UNION ALL SELECT * FROM current_org
    ), invoices AS (
      SELECT i.state, i.due, i.closed_at, t.monthly_cents
      FROM pro_invoices i JOIN pro_terms t USING(pro_id,version)
    )
    SELECT (SELECT count(*) FROM pro_licenses) applicants,
      (SELECT count(DISTINCT pro_id) FROM pro_terms) approved,
      (SELECT count(*) FROM current_pro WHERE monthly_cents=0) freePros,
      (SELECT count(*) FROM support_cases WHERE status IN ('received','review')) openCases,
      (SELECT count(*) FROM current_pro) activePros,
      (SELECT count(*) FROM pro_licenses WHERE status='pending') pendingPros,
      (SELECT count(*) FROM subscriptions WHERE expires_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now','+30 days')) renewing,
      (SELECT coalesce(sum(monthly_cents),0) FROM subscriptions) monthlyCents,
      (SELECT coalesce(sum(monthly_cents),0) FROM invoices WHERE state='open' AND due<date('now')) overdueCents,
      (SELECT coalesce(sum(monthly_cents),0) FROM invoices WHERE state='paid'
        AND substr(closed_at,1,7)=strftime('%Y-%m','now')) paidMonthCents,
      (SELECT count(*) FROM privacy_requests WHERE state<>'answered'
        AND created_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now','-7 days')) privacyWaiting,
      (SELECT count(*) FROM audit WHERE created_at>=datetime('now','-24 hours')
        AND action IN ('login.denied','denied.401.post_login','denied.401.post_admin_login','denied.401.post_admin_google')) loginFailures
  `,
    )
    .get()
}

module.exports = function operations(register) {
  register({
    method: 'get',
    admin: true,
    roles: ['admin'],
    tag: 'Administração',
    path: '/admin/operations',
    summary: 'Acompanhar contratos, fila de privacidade e saúde da API',
    description:
      'Totais em centavos, datas UTC. Últimas mil respostas HTTP deste processo, exceto saúde. Sem dados pessoais.',
    output,
    sample: {
      retention: { initial: 1, lost: 0 },
      applicants: 3,
      approved: 1,
      freePros: 0,
      openCases: 0,
      activePros: 1,
      pendingPros: 2,
      renewing: 0,
      monthlyCents: 12000,
      overdueCents: 0,
      paidMonthCents: 0,
      privacyWaiting: 0,
      loginFailures: 0,
      count: 0,
      serverErrors: 0,
      limited: 0,
      p95Ms: null,
    },
    handle({ db, metrics }) {
      return { ...summary(db), retention: retention(db), ...metrics.snapshot() }
    },
  })
}
module.exports.summary = summary
module.exports.retention = retention
