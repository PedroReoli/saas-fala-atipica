import test from 'node:test'
import assert from 'node:assert/strict'
import { empty, example, illustrate, lines, pictureName, vocabulary } from '../src/support/custom.ts'

test('a figura acompanha a frase ao mover linhas e não é herdada ao trocar a mensagem', () => {
  const saved = [{ text: 'Quero ler', picture: 'livro' }, { text: 'Vamos brincar', picture: 'bola' }]
  const reordered = illustrate(lines('Vamos brincar\n\n Quero ler '), saved)
  assert.deepEqual(reordered, [saved[1], saved[0]])
  const renamed = illustrate(lines('Vamos dormir'), saved)
  assert.equal(renamed[0].picture, undefined)
  assert.deepEqual(illustrate([], saved), [])
  assert.deepEqual(vocabulary(saved), ['livro', 'bola'])
})

test('a brincadeira usa cada figura uma única vez, sem inserir frases do adulto como palavras', () => {
  assert.deepEqual(vocabulary(empty.phrases), [])
  const cards = [
    { text: 'Vamos para casa', picture: 'casa' },
    { text: 'Posso ficar?' },
    { text: 'Quero ir', picture: 'casa' },
    { text: 'Quero uma maçã', picture: 'maca' },
  ]
  assert.deepEqual(vocabulary(cards.slice(0, 3)), ['casa'])
  assert.deepEqual(vocabulary(cards).map(pictureName), ['casa', 'maçã'])
  assert.equal(pictureName('passaro'), 'pássaro')
  assert.equal(pictureName('arvore'), 'árvore')
  assert.equal(pictureName('sofa'), 'sofá')
})

test('o exemplo é editável, limitado e não altera o modelo nem a sessão vazia', () => {
  const serialized = example.map(row => row.text).join('\n')
  const pages = illustrate(lines(serialized), example)
  assert.deepEqual(pages, example)
  pages[0].text = 'Outra mensagem'
  assert.notEqual(pages[0].text, example[0].text)
  assert.equal(lines(serialized + '\n' + 'x'.repeat(49)), null)
  assert.deepEqual(empty, { phrases: [], tasks: [], story: [], large: false, manualVoice: false })
})
