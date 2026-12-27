import assert from 'node:assert/strict'
import test from 'node:test'
import { diagnostics } from '../src/operations/signalRules.ts'

const now = Date.UTC(2026, 11, 27, 12)
const before = ms => new Date(now - ms).toISOString()
const base = {
  backupAt: before(26 * 3600000),
  freeBytes: 25000000,
  open: 0,
  failures: [],
  jobs: [{ kind: 'database', state: 'passed' }, { kind: 'audit', state: 'passed' }],
}
const read = overrides => diagnostics({ ...base, ...overrides }, now)

test('backup aceita exatamente 26 horas e distingue atraso, ausência e relógio futuro', () => {
  assert.deepEqual(read({}), { attention: [], review: [] })
  assert.match(read({ backupAt: before(26 * 3600000 + 1) }).attention[0], /atrasada/)
  assert.match(read({ backupAt: null }).review[0], /sem sinal/)
  assert.match(read({ backupAt: before(-1) }).review[0], /relógio/)
})

test('zero no volume exige resposta e falta de medição exige conferência', () => {
  assert.match(read({ freeBytes: 0 }).attention[0], /Sem espaço/)
  assert.match(read({ freeBytes: null }).review[0], /indisponível/)
})

test('nova inspeção em andamento preserva o alerta anterior até haver novo resultado', () => {
  const jobs = [{ kind: 'database', state: 'running' }, { kind: 'database', state: 'failed' }, ...base.jobs]
  assert.match(read({ jobs }).attention[0], /Banco com falha/)
  assert.match(read({ jobs }).review[0], /Banco em verificação/)
  assert.deepEqual(read({ jobs: [...base.jobs, ...jobs.slice(1)] }), { attention: [], review: [] })
  assert.equal(read({ jobs: [] }).review.length, 2)
})

test('limita erros a quinze minutos, separa incidentes e não repassa identificadores', () => {
  const failures = [0, 900000, 900001, -1].map(ms => ({ at: before(ms), requestId: 'id-interno' }))
  const result = read({ failures, open: 1 })
  assert.equal(result.attention.length, 2)
  assert.match(result.attention.join(' '), /\(2\)/)
  assert.doesNotMatch(JSON.stringify(result), /id-interno/)
})
