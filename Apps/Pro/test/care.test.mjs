import assert from 'node:assert/strict'
import test from 'node:test'
import { activityNames, confirmGoal, draft, plan } from '../src/clinical/careModel.ts'

const row = { slot: 1, goal: 'Nomear', guidance: 'Escolha uma das figuras.', game: 'adivinha', status: 'active',
  proId: 'pro-1', name: 'Profissional', version: 1, updatedAt: '2026-12-20T11:26:00Z' }

test('editor inicia privado e envia apenas campos editáveis e versão', () => {
  assert.equal(draft().status, 'paused')
  assert.deepEqual(Object.keys(draft(row)).sort(), ['game', 'goal', 'guidance', 'slot', 'status', 'version'])
  assert.equal(activityNames.size, 11)
  assert.throws(() => plan.parse({ items: [{ ...row, note: 'Texto privado' }] }))
  assert.throws(() => plan.parse({ items: Array(6).fill(row) }))
})

test('recibo de outro autor, versão ou jogo não confirma a edição', () => {
  const input = { ...draft(row), version: 0 }
  assert.deepEqual(confirmGoal(row, row.proId, input), row)
  for (const changes of [{ slot: 2 }, { game: 'palavras' }, { version: 3 }, { proId: 'pro-2' }, { status: 'paused' }])
    assert.throws(() => confirmGoal({ ...row, ...changes }, row.proId, input))
})
