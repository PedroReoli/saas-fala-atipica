import assert from 'node:assert/strict'
import test from 'node:test'
import { routines, responses, reply } from '../src/family/routines.ts'

test('cada rotina oferece um modelo ligado ao gesto e outro que amplia a palavra', () => {
  const concepts = [/banana/i, /bola/i, /gato/i]
  assert.equal(routines.length, concepts.length)
  for (const [i, routine] of routines.entries()) {
    assert.match(reply(routine, 'gesture'), concepts[i])
    assert.match(reply(routine, 'word'), concepts[i])
    assert.notEqual(reply(routine, 'gesture'), reply(routine, 'word'))
  }
})

test('a pausa é uma escolha em todas as situações e encerra a proposta', () => {
  assert.ok(responses.some(([id]) => id === 'pause'))
  for (const routine of routines) assert.match(reply(routine, 'pause'), /Tudo bem parar/)
})
