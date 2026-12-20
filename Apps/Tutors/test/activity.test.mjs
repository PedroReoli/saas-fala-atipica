import assert from 'node:assert/strict'
import test from 'node:test'
import {
  activityWindow, agenda, appointmentInfo, conversation, duration, gameName, latestGuidance, rounds,
} from '../src/family/activityRules.ts'

const now = new Date(2026, 11, 20, 10)
const local = (day, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString()
const attempt = (playedAt, score = 0) => ({ playedAt, score })
const visit = (id, day, overrides) => ({
  id, startsAt: local(day), state: 'planned', confirmed: false, version: 1, ...overrides,
})

test('sem histórico não gera desempenho, e uma rodada com zero acertos conta como atividade', () => {
  const empty = activityWindow([], 0, now)
  assert.equal(empty.today, 0)
  assert.equal(empty.week, 0)
  assert.equal(empty.history.length, 0)
  const first = activityWindow([attempt(local(20))], 1, now)
  assert.equal(first.today, 1)
  assert.equal(first.history[0].score, 0)
  assert.equal(first.week, 1)
})

test('janela local inclui hoje e os seis dias anteriores, inclusive na virada do dia', () => {
  const items = [local(13, 23, 59), local(14), local(19, 23, 59), local(20), local(21)].map(date => attempt(date))
  const result = activityWindow(items, items.length, now)
  assert.deepEqual(result.days.map(day => day.count), [1, 0, 0, 0, 0, 1, 1])
  assert.equal(result.week, 3)
  assert.equal(result.today, 1)
  assert.equal(items[0].playedAt, local(13, 23, 59))
})

test('ordena as últimas 100 e identifica períodos incompletos sem inflar a semana', () => {
  const items = Array.from({ length: 101 }, (_, i) => attempt(local(20, 0, i)))
  const result = activityWindow(items, 101, now)
  assert.equal(result.week, 100)
  assert.equal(result.partialWeek, true)
  assert.equal(result.partialToday, true)
  assert.equal(result.history.length, 100)
  assert.equal(result.days[0].incomplete, true)
  assert.equal(result.days[6].incomplete, true)
  const mixed = activityWindow([attempt(local(18)), ...items.slice(2)], 101, now)
  assert.equal(mixed.days[4].incomplete, true)
  assert.equal(mixed.days[5].incomplete, false)
  assert.equal(mixed.partialToday, false)
  assert.equal(result.history[0].playedAt, local(20, 1, 40))
  assert.equal(activityWindow(items.slice(1), 100, now).partialWeek, false)
  const older = activityWindow([attempt(local(13)), ...items.slice(2)], 103, now)
  assert.equal(older.partialWeek, false)
  assert.equal(older.partialToday, false)
})

test('agenda não oferece confirmação de horário cancelado, iniciado, confirmado ou vencido', () => {
  const next = visit('a', 21)
  assert.equal(appointmentInfo(next, now).canConfirm, true)
  for (const changes of [{ state: 'cancelled' }, { state: 'finished' }, { state: 'started' },
    { confirmed: true }, { startsAt: now.toISOString() }]) {
    assert.equal(appointmentInfo({ ...next, ...changes }, now).canConfirm, false)
  }
  const moved = appointmentInfo({ ...next, version: 3 }, now)
  assert.equal(moved.canConfirm, true)
  assert.match(moved.label, /Novo horário/)
})

test('versão cancelada prevalece sobre agendamento anterior e atendimentos não se repetem', () => {
  const cancelled = visit('a', 21, { state: 'cancelled', version: 2 })
  const items = [visit('d', 24), visit('b', 22), cancelled, visit('c', 20, { state: 'started' }),
    visit('e', 5, { state: 'finished' }), visit('f', 10, { state: 'cancelled' })]
  const list = agenda(items, visit('a', 21), now)
  assert.deepEqual(list.upcoming.map(item => item.id), ['b', 'd'])
  assert.deepEqual(list.cancelled, [cancelled])
  assert.deepEqual(list.started.map(item => item.id), ['c'])
  assert.deepEqual(list.earlier.map(item => item.id), ['f', 'e'])
  assert.deepEqual(agenda([], null, now).upcoming, [])
})

test('seleciona somente orientação preenchida dos relatórios recebidos', () => {
  assert.equal(latestGuidance([]), null)
  const report = { updatedAt: local(18), guidance: 'Retomar o jogo escolhido.' }
  const items = [report, { updatedAt: local(19), guidance: ' ' }, { updatedAt: local(20), guidance: null },
    { updatedAt: local(15), guidance: 'Anterior' }]
  assert.equal(latestGuidance(items), report)
})

test('nomes, duração e pluralização visíveis à família', () => {
  assert.equal(gameName('memoria-auditiva'), 'Memória Auditiva')
  assert.equal(gameName('monte-a-frase'), 'Monte a Frase')
  assert.equal(gameName('outro'), 'Atividade do Kids')
  assert.equal(duration(0), '0 s')
  assert.equal(duration(120), '2 min')
  assert.equal(duration(145), '2 min 25 s')
  assert.equal(rounds(1), '1 rodada')
  assert.equal(rounds(0), '0 rodadas')
})

test('agrega duração por jogo apenas nos últimos sete dias, sem usar notas ou misturar períodos', () => {
  const play = (day, game, seconds) => ({ playedAt: local(day), game, seconds })
  const values = [play(13, 'palavras', 800), play(14, 'palavras', 30), play(20, 'adivinha', 20),
    play(19, 'palavras', 5), play(21, 'adivinha', 70)]
  assert.deepEqual(activityWindow(values, 5, now).games, [
    { game: 'adivinha', count: 1, seconds: 20 },
    { game: 'palavras', count: 2, seconds: 35 },
  ])
  assert.deepEqual(activityWindow([], 0, now).games, [])
  const partial = activityWindow(Array(105).fill(play(20, 'adivinha', 1)), 105, now)
  assert.deepEqual(partial.games, [{ game: 'adivinha', count: 100, seconds: 100 }])
  assert.equal(partial.partialWeek, true)
})

test('novos jogos têm nome e pergunta de conversa sem reproduzir entradas desconhecidas', () => {
  const catalog = [
  ['trilha-das-silabas', 'Trilha das Sílabas'],
  ['casa-das-rimas', 'Casa das Rimas'],
  ['cesto-das-coisas', 'Cesto das Coisas'],
  ['antes-e-depois', 'Antes e Depois'],
  ['mapa-dos-bichos', 'Mapa dos Bichos'],
  ]
  for (const [game, label] of catalog) {
    assert.equal(gameName(game), label)
    assert.notEqual(conversation(game), conversation('outro'))
  }
  assert.ok(!conversation('nome privado').includes('nome privado'))
})
