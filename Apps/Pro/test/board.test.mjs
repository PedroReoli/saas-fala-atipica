import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { appendBoard, picture, proposal, symbols } from '../src/clinical/boardModel.ts'

test('o PRO usa os mesmos 30 nomes de arquivo e imagens da prancha infantil', () => {
  assert.equal(new Set(symbols).size, 30)
  for (const symbol of symbols) {
    const path = picture(symbol)
    assert.deepEqual(readFileSync(new URL('../public' + path, import.meta.url)),
      readFileSync(new URL('../../Kids/src' + path, import.meta.url)))
  }
  assert.throws(() => picture('outro'))
})

test('a prancha limita cartões, evita ambiguidades e preserva o rascunho', () => {
  const cards = symbols.slice(0,6).map(symbol => ({ symbol, phrase: 'Quero ' + symbol }))
  const text = proposal(cards)
  assert.match(text, /árvore → Quero árvore/)
  assert.equal(appendBoard('Rascunho', text), 'Rascunho\n\n' + text)
  assert.equal(appendBoard(text, text), null)
  assert.equal(appendBoard('a'.repeat(499), text), null)
  for (const invalid of [[], [...cards, cards[0]], [cards[0], { symbol: 'livro', phrase: ' quero ARROZ ' }],
    [{ symbol: 'livro', phrase: ' ' }], [{ symbol: 'livro', phrase: 'x'.repeat(49) }]]) assert.equal(proposal(invalid), '')
})
