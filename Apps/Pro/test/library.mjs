import test from 'node:test'
import assert from 'node:assert/strict'
import { ideas, comparePeriods, observationFor } from '../src/clinical/activityLibrary.ts'
import { activityNames } from '../src/clinical/careModel.ts'
import { selectedTopics, topics } from '../src/clinical/ReportModels.ts'

test('biblioteca cobre os jogos com propostas compatíveis com o plano', () => {
  assert.deepEqual(ideas.map(r => r.game).sort(), [...activityNames.keys()].sort())
  for (const row of ideas) {
    assert.ok(row.goal.length && row.goal.length <= 180)
    assert.ok(row.guidance.length && row.guidance.length <= 500)
  }
})

test('modelo preserva a ordem e ignora conteúdo livre ou inválido', () => {
  const [first, second] = topics.map(t => t.title)
  assert.deepEqual(selectedTopics(JSON.stringify([second, first, second])), [second, first])
  for (const value of [null, '[', 'false', '["texto livre"]', 'x'.repeat(2001)]) assert.deepEqual(selectedTopics(value), [])
})

const now = new Date(2026, 11, 31, 12)
const row = (day, hour = 0) => ({ playedAt: new Date(2026, 11, day, hour).toISOString(), correct: 3, wrong: 2 })
test('períodos adjacentes não sobrepõem os limites e excluem futuro', () => {
  const rows = [row(17), row(18), row(24, 23), row(25), row(31, 12), row(31, 13)]
  const result = comparePeriods(rows, rows.length, now, 7)
  assert.deepEqual(result.map(r => [r.count, r.correct, r.attempts, r.partial]), [[2,6,10,false],[2,6,10,false]])
})
test('período truncado e ausência de dados são distintos', () => {
  assert.deepEqual(comparePeriods([row(22)], 101, now, 7).map(r => r.partial), [true, false])
  assert.deepEqual(comparePeriods([], 0, now, 30).map(r => r.partial), [false, false])
})

test('impressão exige versão atual, paciente, profissional e atendimento corretos', async () => {
  const { printableReport } = await import('../src/clinical/ReportsData.ts')
  const row = { id:'r', childId:'c', appointmentId:'a', proId:'p', tutorId:null, version:2,
    updatedAt:'2026-10-12T00:00:00.000Z', summary:'Texto', guidance:null }
  const client = { user: {id:'p'}, request: async () => row }
  const ctx = { childId:'c', appointmentId:'a', client }
  assert.deepEqual(await printableReport(ctx, row), { summary:'Texto', guidance:null, version:2 })
  for (const changes of [{version:1}, {childId:'b'}, {appointmentId:'b'}, {proId:'b'}, {summary:'Outra versão'}]) {
    await assert.rejects(printableReport(ctx, {...row, ...changes}))
  }
})

test('cada atividade tem uma ressalva específica e jogos desconhecidos não herdam inferências', () => {
  const fallback = observationFor('atividade-nova')
  const notes = [...activityNames.keys()].map(observationFor)
  assert.equal(new Set(notes).size, activityNames.size)
  assert.ok(!notes.includes(fallback))
  assert.match(observationFor('memoria-auditiva'), /sem som/)
  assert.match(observationFor('trilha-das-silabas'), /Não informam como/)
  assert.match(observationFor('adivinha'), /nomear espontaneamente/)
})
