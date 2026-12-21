import assert from 'node:assert/strict'
import test from 'node:test'
import { calendar, isEntry, journalPrefix, prompts, validMessage } from '../src/family/home.ts'

test('diário não envia só o título e aceita mensagens comuns', () => {
  for (const [title] of prompts) {
    assert.equal(validMessage(journalPrefix(title) + '   '), false)
    assert.equal(validMessage(journalPrefix(title) + 'Escolheu uma fruta.'), true)
  }
  assert.equal(validMessage('Boa tarde'), true)
  assert.equal(validMessage('  '), false)
})

test('filtro do diário inclui apenas relatos do próprio responsável', () => {
  const entry = { senderId: 'a', text: journalPrefix('Uma pausa') + 'Paramos um pouco.' }
  assert.ok(isEntry(entry, 'a'))
  assert.equal(isEntry(entry, 'b'), false)
  assert.equal(isEntry({ ...entry, text: 'Mensagem livre' }, 'a'), false)
})

test('calendário trata virada de ano e exclui cancelados', () => {
  const slot = (day, state = 'planned') => ({ state, startsAt: new Date(2026, 11, day).toISOString() })
  const items = [slot(31), slot(32), slot(32, 'cancelled'), slot(38)]
  const now = new Date(2026, 11, 31)
  assert.deepEqual(calendar(items, now, 0).map(d => d.visits.length), [1, 1, 0, 0, 0, 0, 0])
  assert.deepEqual(calendar(items, now, 1)[0].visits, [items[3]])
})
