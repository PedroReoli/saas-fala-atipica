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

test('calendário local ordena as consultas e preserva os horários originais', async () => {
  const { civilDay } = await import('../src/family/home.ts')
  const now = new Date(2026, 0, 2, 23)
  assert.equal(civilDay(now), '2026-01-02')
  const late = { startsAt: now.toISOString() }
  const early = { startsAt: new Date(2026, 0, 2, 3).toISOString() }
  const items = [late, early]
  assert.deepEqual(calendar(items, now, 0)[0].visits, [early, late])
  assert.equal(items[0], late)
  assert.equal(civilDay(calendar([], now, -1)[0].date), '2025-12-26')
})

test('biblioteca por autor ignora acentos e evita expor resumos sem orientação', async () => {
  const { filterGuides } = await import('../src/family/home.ts')
  const entries = [{ proId: 'a', guidance: 'Cantar música' }, { proId: 'b', guidance: 'Ouvir música' }, { proId: 'c', guidance: null, summary: 'Música' }]
  assert.deepEqual(filterGuides(entries, '', ' MUSICA '), entries.slice(0, 2))
  assert.deepEqual(filterGuides(entries, 'b', 'musica'), [entries[1]])
  assert.deepEqual(filterGuides(entries, 'c', ''), [])
})

test('semana conta somente consultas concluídas e orientações atualizadas no período', async () => {
  const { weeklyCare } = await import('../src/family/home.ts')
  const start = new Date(2026, 0, 2)
  const end = new Date(2026, 0, 8)
  const visits = ['finished', 'cancelled', 'planned'].map(state => ({ startsAt: start.toISOString(), state }))
  const reports = [start, end, new Date(+end + 1), new Date(+start - 1)].map(date => ({ updatedAt: date.toISOString(), guidance: 'A' }))
  assert.deepEqual(weeklyCare(visits, reports, start, end), { finished: 1, guidance: 2 })
})
