import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import test from 'node:test'
import ts from 'typescript'

// No Node, verificar o PNG real e usar seu caminho como identificador no lugar
// do registro de imagens do Metro. Executar as mesmas regras TypeScript do app.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && existsSync(new URL(specifier + '.ts', context.parentURL))) {
      return next(specifier + '.ts', context)
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.endsWith('.png')) {
      assert.equal(readFileSync(new URL(url)).subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
      return { shortCircuit: true, format: 'commonjs', source: 'module.exports = ' + JSON.stringify(url) }
    }
    if (!url.endsWith('.ts')) return next(url, context)
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    })
    return { shortCircuit: true, format: 'commonjs', source: outputText }
  },
})
const require = createRequire(import.meta.url)
const { rounds, buildWord } = require('../src/games/classic/rounds.ts')
const { initial, play } = require('../src/games/classic/play.ts')
const { igualDiferenteService } = require('../src/services/igualDiferenteService.ts')
const { palavrasService } = require('../src/services/palavrasService.ts')
hooks.deregister()

function solve(cards, start) {
  const card = cards[start.index]
  let state = start
  for (const expected of card.answer) {
    const index = card.choices.findIndex((v, i) => v === expected && !state.selected.includes(i))
    assert.ok(index >= 0)
    state = play(cards, state, { type: 'choose', index })
  }
  if (card.word) {
    assert.equal(buildWord(card, state.selected).replaceAll(' ', ''), card.solution)
    state = play(cards, state, { type: 'check' })
  }
  return state
}

for (const game of ['adivinha', 'igual-diferente', 'cena-certa', 'palavras']) {
  test(game + ' · três níveis com conclusão, última resposta e toque repetido', () => {
    for (const level of [1, 2, 3]) {
      const cards = rounds(game, level)
      assert.equal(cards.length, 3)
      let state = initial
      for (const [i, card] of cards.entries()) {
        assert.equal(state.index, i)
        assert.ok(card.pictures.every(image => image.imagem && image.nome))
        assert.equal(play(cards, state, { type: 'next' }), state)
        state = solve(cards, state)
        assert.ok(state.solved)
        assert.equal(state.correct, i + 1)
        assert.equal(play(cards, state, { type: 'choose', index: 0 }), state)
        state = play(cards, state, { type: 'next' })
      }
      assert.equal(state.correct, 3)
      assert.equal(state.wrong, 0)
    }
  })
  test(game + ' · duas dicas, várias tentativas e um único erro', () => {
    const cards = rounds(game, game === 'palavras' ? 2 : 1)
    const card = cards[0]
    let state = initial
    for (let i = 0; i < 2; i++) {
      const different = card.choices.findIndex(choice => choice !== card.answer[0])
      assert.ok(different >= 0)
      state = play(cards, state, { type: 'choose', index: different })
      if (card.word) {
        while (state.selected.length < card.answer.length) {
          const index = card.choices.findIndex((_, j) => !state.selected.includes(j))
          assert.ok(index >= 0)
          state = play(cards, state, { type: 'choose', index })
        }
        state = play(cards, state, { type: 'check' })
      }
      assert.equal(state.hints, i + 1)
      assert.equal(state.wrong, 1)
      assert.ok(!state.solved)
    }
    state = solve(cards, state)
    assert.ok(state.solved)
    assert.equal(state.wrong, 1)
    assert.equal(state.correct, 0)
    assert.equal(play(cards, state, { type: 'next' }).hints, 0)
  })
}

test('misturar níveis mantém objetos distintos e muda a ilustração no par igual', () => {
  for (const level of [1, 2, 3, 'tudo']) {
    for (const same of [true, false]) {
      const [left, right] = igualDiferenteService.pair(level, same)
      assert.equal(left.objetoId === right.objetoId, same)
      assert.notEqual(left.imagem, right.imagem)
    }
  }
})

test('palavras preserva acento, lacunas repetidas, peças independentes e desfazer', () => {
  const words = [1, 2, 3].flatMap(level => palavrasService.getWords(level))
  assert.equal(words.length, 16)
  assert.ok(words.some(word => word.answer.join('') === 'SOFÁ'))
  for (const word of words) {
    const card = { word, answer: word.answer, choices: word.options, solution: word.palavra }
    const cards = [card]
    const first = play(cards, initial, { type: 'choose', index: 0 })
    assert.equal(play(cards, first, { type: 'choose', index: 0 }), first)
    assert.deepEqual(play(cards, first, { type: 'undo' }), initial)
    assert.ok(solve(cards, initial).solved)
  }
})

test('erro no último desafio aparece no resultado final mesmo após correção', () => {
  const cards = rounds('igual-diferente', 1)
  let state = initial
  for (let n = 0; n < 2; n++) state = play(cards, solve(cards, state), { type: 'next' })
  const index = cards[2].choices.findIndex(value => value !== cards[2].solution)
  state = play(cards, state, { type: 'choose', index })
  const result = solve(cards, state)
  assert.deepEqual([result.correct, result.wrong, result.solved], [2, 1, true])
  assert.equal(play(cards, result, { type: 'next' }), result)
})

test('a comparação explica o nome das figuras mesmo quando a aparência varia', () => {
  for (const card of rounds('igual-diferente', 2)) {
    assert.ok(card.explanation.startsWith(card.solution))
    for (const p of card.pictures) assert.ok(card.explanation.toLowerCase().includes(p.nome.toLowerCase()))
  }
})
