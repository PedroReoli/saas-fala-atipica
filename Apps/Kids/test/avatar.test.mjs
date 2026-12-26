import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  keys,
  parts,
  labels,
  readLook,
  scope,
  shuffle,
  dyes,
  shirts,
  skies,
  tones,
} from '../src/avatar/model.ts'
import { adjust, routines, step } from '../src/support/rules.ts'

test('cada opção do editor tem nome e preserva apenas índices do catálogo', () => {
  for (const k of keys) {
    assert.ok(labels[k])
    for (const [i, label] of parts[k].entries()) {
      assert.ok(label)
      const draft = { ...initial, [k]: i }
      assert.deepEqual(readLook({ ...draft, token: 'descartar' }), draft)
    }
  }
  for (const [k, palette] of Object.entries({ tone: tones, dye: dyes, shirt: shirts, sky: skies }))
    assert.equal(parts[k].length, palette.length)
})
test('índices inválidos, ausentes e formatos estranhos falham', () => {
  for (const k of keys)
    for (const i of [-1, 0.5, NaN, '3', null, undefined, parts[k].length])
      assert.throws(() => readLook({ ...initial, [k]: i }))
  for (const value of [null, [], true, {}]) assert.throws(() => readLook(value))
})
test('os dois extremos do sorteio retornam avatares válidos e independentes', () => {
  for (const value of [0, 0.99999999]) {
    const next = shuffle(() => value)
    assert.deepEqual(readLook(next), next)
    for (const k of keys) assert.equal(next[k], value === 0 ? 0 : parts[k].length - 1)
    assert.notEqual(next, initial)
  }
})
test('o espaço de armazenamento distingue origem, perfil, criança e delimitadores', () => {
  const inputs = [
    ['a', 'b', 'c'],
    ['d', 'b', 'c'],
    ['a', 'd', 'c'],
    ['a', 'b', 'd'],
    ['a', 'b.c', 'd'],
    ['a', 'b', 'c.d'],
  ]
  assert.equal(new Set(inputs.map((x) => scope(...x))).size, inputs.length)
})
test('ritmo considera duas rodadas completas e nunca ultrapassa níveis disponíveis', () => {
  const base = { level: 1, streak: 0 }
  const first = adjust(base, 1, 0)
  assert.deepEqual(first, { level: 1, streak: 1 })
  assert.deepEqual(adjust(first, 0, 0), base)
  assert.deepEqual(adjust(first, 1, 1), base)
  assert.deepEqual(adjust(first, 1, 2), base)
  assert.deepEqual(adjust(first, 2, 0), { level: 2, streak: 0 })
  assert.equal(adjust({ level: 3, streak: 1 }, 1, 0).level, 3)
  assert.equal(adjust({ level: 3, streak: 1 }, 1, 2).level, 2)
})
test('cada rotina tem início, conclusão e retorno sem sair do intervalo', () => {
  for (const [, ...tasks] of routines) {
    assert.ok(tasks.length > 1)
    let current = step(0, tasks.length, -1)
    assert.equal(current, 0)
    for (const task of tasks) {
      assert.equal(tasks[current], task)
      current = step(current, tasks.length, 1)
    }
    assert.equal(step(current, tasks.length, 1), tasks.length)
    assert.equal(step(current, tasks.length, -1), tasks.length - 1)
  }
})

import { lines } from '../src/support/custom.ts'
import { islands } from '../src/world/story.ts'

test('migra escolhas anteriores sem alterar índices de cabelo e acessórios', () => {
  const { friend, fur, ...legacy } = initial
  assert.deepEqual(readLook(legacy), initial)
  assert.equal(parts.hair[5], 'Sem cabelo')
  assert.equal(parts.accessory[4], 'Aparelho auditivo')
  assert.throws(() => readLook({...legacy, friend:1}))
})
test('cada lugar tem duas escolhas com dois finais distintos por escolha', () => {
  const endings = islands.flatMap(island => island.choices.flatMap(choice => choice.endings.map(pair => pair[1])))
  assert.equal(islands.length,5)
  assert.equal(new Set(endings).size,20)
  assert.ok(endings.every(line=>line.trim()))
})
test('frases e passos descartam linhas vazias e respeitam os limites', () => {
  assert.deepEqual(lines('  água  \r\n\n   brincar'),['água','brincar'])
  assert.deepEqual(lines(''),[])
  assert.equal(lines('fala\0'),null)
  assert.equal(lines('a'.repeat(49)),null)
  assert.equal(lines('a\n'.repeat(7)),null)
  assert.equal(lines('a\n'.repeat(6)).length,6)
})
