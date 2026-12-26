import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blank, earn, balance, wear, readAlbum, frames } from '../src/collection/rules.ts'
import { bound, profiles } from '../src/navigation/preferences.ts'
import { clues } from '../src/world/clues.ts'

test('repetir uma brincadeira ou equipar a mesma moldura não desconta nem dá folhas extras', () => {
  const one = earn(blank, 'story-0')
  assert.equal(earn(one, 'story-0'), one)
  assert.equal(wear(one, 1), one)
  const wearing = wear(one, 0)
  assert.equal(balance(wearing), 0)
  assert.deepEqual(wear(wear(wearing, null), 0), wearing)
  assert.deepEqual(wear(wearing, frames.length), wearing)
  assert.deepEqual(blank.stamps, [])
})

test('álbum rejeita saldo negativo, medalhas repetidas, itens desconhecidos e moldura não adquirida', () => {
  const ids = ['trail']
  assert.deepEqual(readAlbum({...blank, stamps:ids, extra:true}, ids), {...blank, stamps:ids})
  for (const data of [{owned:[0]}, {stamps:['trail','trail']}, {stamps:['old']}, {owned:[-1]}, {wearing:1}])
    assert.throws(() => readAlbum({...blank,...data}, ids))
})

test('trilha inclui uma única resposta em cada trio de imagens', () => {
  assert.equal(clues.length, 5)
  for (const {options,answer} of clues) {
    assert.equal(new Set(options).size, 3)
    assert.ok(options.includes(answer))
  }
})

test('limites da orientação prevalecem sobre níveis locais e perfis não alteram dificuldade', () => {
  for (const n of [1,2,3]) assert.equal(bound(n, {min:2,max:2}), 2)
  assert.equal(bound(3,{min:1,max:2}), 2)
  assert.ok(profiles.every(profile => !('level' in profile)))
  assert.ok(profiles.some(profile => profile.calm && !profile.sound))
})
