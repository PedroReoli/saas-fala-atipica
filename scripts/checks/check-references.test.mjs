import assert from 'node:assert/strict'
import test from 'node:test'
import { probe, validate } from './check-references.mjs'

const url = 'https://doi.org/example'
const source = { id: 'FA01', title: 'Exemplo', authors: 'Autor', year: '2026', url,
  reviewed: '2026-12-27', kind: 'Artigo', strength: 'Indireta', limit: 'Protótipo' }
const bib = '@article{FA01, title = {Exemplo}, url = {' + url + '}}'
test('rejeita duplicação, falta de fonte, data inválida e exportação divergente', () => {
  const check = records => validate(records, bib, '## FA01\n' + url)
  assert.equal(check([source]).ids.size, 1)
  assert.throws(() => check([source, source]), /duplicado/)
  assert.throws(() => check([]), /vazio/)
  assert.throws(() => check([{ ...source, reviewed: '2026-02-30' }]))
  assert.throws(() => validate([source], '', '## FA01\n' + url), /BibTeX/)
  assert.throws(() => validate([source], bib, ''), /ABNT/)
})
test('segue somente destinos HTTPS permitidos e limita o número de saltos', async () => {
  const redirect = address => new Response(null, { status: 302, headers: { location: address } })
  let calls = 0
  assert.equal(await probe(url, () => ++calls === 1 ? redirect('/outra') : new Response()), 200)
  await assert.rejects(probe(url, () => redirect('http://127.0.0.1/')), /fora da lista/)
  await assert.rejects(probe(url, () => redirect(url)), /excesso/)
  await assert.rejects(probe(url, () => new Response(null, { status: 403 })), /403/)
})

test('cada amostra pública cita as mesmas obras que a matriz pedagógica', async () => {
  const { readFileSync } = await import('node:fs')
  const { games } = await import('../../Apps/site/src/app/jogos/catalog.ts')
  const matrix = readFileSync(new URL('../../.docs/references/matriz.md', import.meta.url), 'utf8')
  const rows = matrix.split(/\r?\n/).filter(line => line.startsWith('| [') && line.includes(' · `'))
  assert.equal(rows.length, games.length)
  for (const { id, references } of games) {
    const row = rows.find(line => line.includes('`' + id + '`'))
    assert(row, 'Atividade ausente ' + id)
    const sources = [...row.matchAll(/\[(FA\d+)\]\(bibliografia\.md#(fa\d+)\)/g)]
    assert.deepEqual(sources.map(match => match[1]).sort(), [...references].sort(), id)
    for (const [, key, anchor] of sources) assert.equal(key.toLowerCase(), anchor)
  }
})
