import assert from 'node:assert/strict'
import test from 'node:test'
import { flip, makeDeck, makeSentence, pairHint, place, startMemory } from '../src/games/new/rules.ts'

for (const [level, pairs] of [[1, 2], [2, 3], [3, 4], [100, 4]]) {
  test('Memória Auditiva · pares, dica e conclusão no nível ' + level, () => {
    const deck = makeDeck(level, () => 0.35)
    let round = { ...startMemory(level), deck }
    assert.equal(deck.length, 2 * pairs)
    assert.equal(new Set(deck).size, pairs)
    for (let i = 0; i < pairs; i++) {
      const [first, second] = pairHint(round)
      assert.notEqual(first, second)
      assert.equal(deck[first], deck[second])
      round = flip(round, second)
      assert.deepEqual(pairHint(round), [second, first])
      assert.equal(flip(round, second), round)
      round = flip(round, first)
      assert.equal(flip(round, second), round)
      assert.equal(round.found.length, 2 * (i + 1))
    }
    assert.equal(round.wrong, 0)
    assert.deepEqual(pairHint(round), [])
    assert.equal(flip(round, 0), round)
  })
}

test('Memória Auditiva · erro não desaparece nem se repete ao tentar novamente', () => {
  let round = startMemory(1)
  round.deck = ['Casa', 'Gato', 'Gato', 'Casa']
  assert.equal(flip(round, -1), round)
  for (let i = 0; i < 3; i++) {
    round = flip(flip(round, 0), 1)
    assert.equal(flip(round, 2), round)
    assert.deepEqual(pairHint(round), [])
    assert.deepEqual(round.open, [0, 1])
    round = { ...round, open: [] }
  }
  round = flip(flip(round, 0), 3)
  round = flip(flip(round, 1), 2)
  assert.equal(round.wrong, 1)
  assert.equal(round.found.length, 4)
})

for (const [level, random, phrase, length] of [
  [1, 0, 'O menino chuta a bola', 3], [1, 0.99, 'A menina pula corda', 3],
  [2, 0.4, 'O cachorro corre no parque', 4], [2, 0.7, 'A menina empurra o carrinho', 4],
  [3, 0.3, 'O pai lê um livro para a criança', 5], [3, 0.6, 'A avó entrega um presente ao neto', 5],
  [3, 0.2, 'O menino dá uma maçã à professora', 5], [3, 0.9, 'A menina mostra o desenho à mãe', 5],
]) {
  test('Monte a Frase · ' + phrase, () => {
    let round = makeSentence(level, () => random)
    assert.equal(round.blocks.join(' '), phrase)
    assert.equal(round.blocks.length, length)
    const correct = round.blocks.map((_, index) => index)
    assert.notDeepEqual(round.order, correct)
    assert.deepEqual([...round.order].sort(), correct)
    for (const index of correct) {
      round = place(round, index)
      assert.equal(place(round, index), round)
    }
    assert.equal(round.wrong, 0)
    assert.equal(round.next, length)
    assert.equal(place(round, length), round)
  })
}

test('Monte a Frase · preserva blocos corretos e registra no máximo um erro por posição', () => {
  let round = place(makeSentence(2), 0)
  for (const index of [3, 2, 3]) {
    round = place(round, index)
    assert.equal(round.next, 1)
    assert.equal(round.retrying, true)
  }
  round = place(round, 1)
  assert.equal(round.retrying, false)
  assert.equal(round.wrong, 1)
  round = place(place(round, 2), 3)
  assert.equal(round.next - round.wrong, 3)
})

test('cada brincadeira tem duas propostas distintas para brincar em dupla', async () => {
  const { together } = await import('../src/games/together.ts')
  const prompts = Object.values(together).flat()
  assert.equal(prompts.length, 22)
  assert.equal(new Set(prompts).size, 22)
  assert.ok(prompts.every(text => text.length > 20 && text.length <= 120))
})

test('cada jogo oferece uma forma de participar sem falar ou repetir palavras', async () => {
  const { together } = await import('../src/games/together.ts')
  for (const [game, prompts] of Object.entries(together)) {
    assert.equal(prompts.length, 2, game)
    assert.ok(prompts.some(text => /gesto|apontar|dedo|escutar|observar|mímica|figura|mãos/u.test(text)), game)
    for (const text of prompts) {
      assert.doesNotMatch(text, /\b(?:repita|diga|fale|pronuncie|responda em voz alta)\b/iu, game)
    }
  }
})
