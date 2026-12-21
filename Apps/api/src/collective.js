const { z } = require('zod')
const { memberRole } = require('./institution')

const month = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/)
const population = ['10–19', '20–49', '50–99', '100 ou mais']
const participation = ['Menos de 25%', '25% a menos de 50%', '50% a menos de 75%', '75% ou mais']
const output = z.discriminatedUnion('suppressed', [
  z.strictObject({ month, suppressed: z.literal(true), population: z.null(), participation: z.null() }),
  z.strictObject({
    month,
    suppressed: z.literal(false),
    population: z.enum(population),
    participation: z.enum(participation),
  }),
])

function suppress(month) {
  return { month, suppressed: true, population: null, participation: null }
}

// A troca de turma mantém janelas separadas. Uma rodada entre matrículas não conta.
function calculate(db, orgId, month) {
  const start = month + '-01T00:00:00.000Z'
  const next = new Date(start)
  next.setUTCMonth(next.getUTCMonth() + 1)
  const { total, active } = db.prepare(`
    WITH windows AS (
      SELECT e.child_id, max($start, e.joined_at) AS first,
        min($end, coalesce(e.revoked_at, $end), coalesce(g.archived_at, $end),
            CASE WHEN l.revoked_at IS NULL THEN $end
                 ELSE strftime('%Y-%m-%dT%H:%M:%fZ', l.revoked_at) END) AS last
      FROM org_enrollments e
      JOIN org_groups g ON g.org_id=e.org_id AND g.id=e.group_id
      JOIN links l ON l.user_id=e.tutor_id AND l.child_id=e.child_id
      JOIN users u ON u.id=e.tutor_id AND u.role='tutor'
      WHERE e.org_id=$org AND e.joined_at < $end
    )
    SELECT count(DISTINCT child_id) AS total,
      count(DISTINCT CASE WHEN EXISTS (
        SELECT 1 FROM attempts a WHERE a.child_id=w.child_id
          AND a.played_at >= w.first AND a.played_at < w.last
      ) THEN child_id END) AS active
    FROM windows w WHERE w.first < w.last
  `).get({ $start: start, $end: next.toISOString(), $org: orgId })

  if (total < 10 || active < 5 || total - active < 5) return suppress(month)
  return {
    month,
    suppressed: false,
    population: population[total < 20 ? 0 : total < 50 ? 1 : total < 100 ? 2 : 3],
    participation: participation[Math.floor((4 * active) / total)],
  }
}

module.exports = function collective(route) {
  route({
    method: 'get',
    path: '/organizations/:orgId/collective',
    roles: ['manager', 'pro'],
    tag: 'Instituições',
    summary: 'Consultar faixas mensais de participação',
    description:
      'Membro ativo. Mês UTC encerrado (YYYY-MM), sem recortes. Conta crianças distintas com matrícula autorizada no mês e a fração com ao menos uma rodada durante a matrícula. ' +
      'A primeira consulta sintética autorizada fixa as faixas da organização. Com menos de 10 pessoas, 5 participantes ou 5 não participantes, ambas as faixas ficam ocultas. Sem habilitação sintética, sempre ocultas.',
    query: z.strictObject({ month }),
    output,
    sample: { month: '2025-01', suppressed: false, population: population[0], participation: participation[2] },
    handle(context) {
      memberRole(context)
      const { db, fail, query: { month }, params: { orgId } } = context
      if (month >= new Date().toISOString().slice(0, 7)) {
        fail(400, 'INVALID_INPUT', 'Escolha um mês já encerrado em UTC.')
      }
      if (!['development', 'test'].includes(process.env.NODE_ENV) || process.env.FALA_SYNTHETIC_REPORTS !== '1') {
        return suppress(month)
      }

      // A DSL abre BEGIN IMMEDIATE antes da leitura e valida a saída antes do COMMIT.
      const snapshot = db.prepare(`SELECT population, participation FROM org_collective_snapshots
        WHERE org_id=? AND month=?`).get(orgId, month)
      if (snapshot) return { month, suppressed: snapshot.population === null, ...snapshot }

      const report = calculate(db, orgId, month)
      db.prepare(`INSERT INTO org_collective_snapshots(org_id, month, population, participation)
        VALUES (?, ?, ?, ?)`).run(orgId, month, report.population, report.participation)
      return report
    },
  })
}
