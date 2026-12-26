import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import {
  arrows, challenges, explorations, guide, initial, instructions, isExploration, move, step,
} from '../src/games/explore/rules.ts'
import { createClient } from '../src/sync/client.ts'

const game = (index, level = 1, value = 0.99) => challenges(explorations[index], level, () => value)
const play = (card, moves, state = initial(card)) => moves.reduce((s, action) => move(card, s, action), state)

for (const level of [1, 2, 3]) {
  test('sílabas · desfazer, pistas e correção no nível ' + level, () => {
    const cards = game(0, level)
    assert.equal(cards.length, 3)
    assert.equal(Math.max(...cards.map(c => c.count)), level + 1)
    for (const card of cards) {
      assert.equal(card.parts.replaceAll(' · ', ''), card.word)
      const empty = initial(card)
      assert.equal(move(card, empty, 'Conferir'), empty)
      const extra = play(card, [...Array(7).fill('Bater'), 'Conferir'])
      assert.equal(extra.beats, 5)
      assert.equal(extra.missed, true)
      assert.match(instructions(card, extra).answer, new RegExp(String(card.count)))
      const done = play(card, [...Array(5 - card.count).fill('Desfazer'), 'Conferir'], extra)
      assert.ok(done.solved && done.missed)
      assert.equal(move(card, done, 'Bater'), done)
    }
  })

  test('rimas · uma única combinação possível no nível ' + level, () => {
    for (const card of game(1, level, 0.21)) {
      assert.equal(card.options.length, level + 1)
      assert.ok(card.word.endsWith(card.ending))
      assert.deepEqual(card.options.filter(name => name.endsWith(card.ending)), [card.match])
      const different = card.options.find(name => name !== card.match)
      const tried = play(card, [different, different])
      assert.ok(tried.missed && !tried.solved)
      assert.equal(move(card, tried, card.match).solved, true)
      assert.equal(play(card, [card.match]).missed, false)
    }
  })

  test('cestos · ordem livre, sem dupla contagem e com distratores no nível ' + level, () => {
    for (const card of game(2, level)) {
      assert.equal(card.targets.length, level + 1)
      assert.equal(new Set(card.options).size, level * 2 + 1)
      const different = card.options.find(name => !card.targets.includes(name))
      const tried = play(card, [different, card.targets[0], card.targets[0]])
      assert.deepEqual(tried.selected, [card.targets[0]])
      assert.ok(tried.missed && !tried.solved)
      const done = play(card, [...card.targets].reverse())
      assert.ok(done.solved && !done.missed)
    }
  })

  test('história · ordem causal, pista seguinte e recuperação no nível ' + level, () => {
    for (const value of [0.1, 0.99]) {
      const [card] = game(3, level, value)
      const solution = card.story.slice(card.placed)
      assert.notDeepEqual(card.options, solution)
      assert.equal(solution.length, level + 1)
      let state = play(card, [solution.at(-1)])
      assert.ok(state.missed && state.selected.length === 0)
      for (const name of solution) {
        assert.equal(instructions(card, state).answer, 'Agora escolha ' + name + '.')
        state = move(card, state, name)
      }
      assert.ok(state.solved)
    }
  })

  test('mapa · sem atravessar bordas, ajuda alcança o ninho no nível ' + level, () => {
    for (const value of [0.1, 0.99]) {
      const [card] = game(4, level, value)
      const { size, goal } = card
      assert.equal(size, level + 1)
      for (let pos = 0; pos < size * size; pos++) {
        for (const dir of arrows) {
          const next = step(pos, size, dir)
          assert.ok(next >= 0 && next < size * size)
          assert.ok(Math.abs(next % size - pos % size) + Math.abs(Math.floor(next / size) - Math.floor(pos / size)) <= 1)
        }
        if (pos === goal) continue
        let state = { ...initial(card), position: pos }
        for (let i = 0; i < 2 * size && !state.solved; i++) {
          state = move(card, state, guide(state.position, size, goal))
        }
        assert.ok(state.solved && state.position === goal)
      }
    }
  })
}

test('os cinco IDs entram na fila e são retirados apenas após recibo correspondente', async () => {
  assert.equal(isExploration('palavras'), false)
  const data = new Map()
  const posted = []
  const client = createClient('https://example.invalid/api', {
    getAllKeys: async () => [...data.keys()],
    getItem: async key => data.get(key) ?? null,
    setItem: async (key, value) => { data.set(key, value) },
    removeItem: async key => { data.delete(key) },
  }, async (_, { body }) => {
    const row = JSON.parse(body)
    posted.push(row.game)
    return Response.json({ data: { ...row, id: randomUUID(), score: 100 } })
  })
  const session = { userId: 'synthetic', childId: 'child', expiresAt: new Date(Date.now() + 60000).toISOString() }
  for (const id of explorations) {
    assert.equal(isExploration(id), true)
    await client.enqueue(session, { game: id, category: id, correct: 1, wrong: 0, level: 1, seconds: 10,
      requestId: randomUUID(), playedAt: new Date().toISOString() })
  }
  assert.equal(data.size, 5)
  await client.sync(session)
  assert.deepEqual(posted.sort(), [...explorations].sort())
  assert.equal(data.size, 0)
})

test('a correção dá contexto para a escolha e permite outra tentativa', () => {
  for (const card of challenges('cesto-das-coisas', 3, () => 0.4)) {
    for (const option of card.options.filter(name => !card.targets.includes(name))) {
      const attempt = move(card, initial(card), option)
      assert.ok(attempt.feedback.includes(option))
      assert.ok(attempt.feedback.includes(card.group))
      assert.doesNotMatch(attempt.feedback, /undefined/)
      assert.deepEqual(attempt.selected, [])
      assert.equal(move(card, attempt, card.targets[0]).selected.length, 1)
    }
  }
  for (const card of challenges('casa-das-rimas', 3, () => 0.7)) {
    const choice = card.options.find(name => name !== card.match)
    const attempt = move(card, initial(card), choice)
    assert.ok(attempt.feedback.includes(card.word))
    assert.ok(attempt.feedback.includes(choice))
    assert.equal(move(card, attempt, card.match).solved, true)
  }
})
