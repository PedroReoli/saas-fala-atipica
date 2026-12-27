import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { games } from '../src/app/jogos/catalog.ts'
import { play, start } from '../src/app/jogos/play.ts'

const sources = JSON.parse(readFileSync(new URL('../src/references.json', import.meta.url), 'utf8'))

const examples = {
  'igual-diferente': [0, 1],
  'cena-certa': [1, 0],
  adivinha: [0, 1],
  palavras: [0, 1, 0],
  'memoria-auditiva': [0, 1, 1, 2, 0, 3],
  'monte-a-frase': [2, 0, 1, 0],
  'trilha-das-silabas': [0, 2, 1, 0, 0, 0, 2],
  'casa-das-rimas': [2, 1],
  'cesto-das-coisas': [1, 0, 0, 2],
  'antes-e-depois': [2, 1, 0, 1],
  'mapa-dos-bichos': [0, 2, 1, 3, 2],
}

test('cada exemplo tem uma âncora única, referências e figuras locais', () => {
  assert.deepEqual(games.map(game => game.id).sort(), Object.keys(examples).sort())
  for (const { references, pictures } of games) {
    assert.ok(references.length && pictures.length)
    for (const ref of references) assert.ok(sources.some(source => source.id === ref), ref)
    for (const [image, description] of pictures) {
      assert.ok(description.trim())
      const png = readFileSync(new URL('../public/images/' + image + '.png', import.meta.url))
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    }
  }
})

for (const { id, demo } of games) {
  test(id + ' permite tentar de novo e preserva a conclusão', () => {
    let state = start
    for (const index of examples[id]) {
      assert.equal(state.done, false)
      state = play(demo, state, index)
      assert.ok(state.feedback)
    }
    assert.equal(state.done, true)
    assert.ok(state.feedback.includes(demo.explanation))
    assert.equal(play(demo, state, 0), state)
    assert.deepEqual(start.selected, [])
  })
}
