import assert from 'node:assert/strict'
import test from 'node:test'
import { inspect } from './check-reolicode.mjs'

test('aceita o índice web e recusa o retorno de shared ao consumidor', () => {
  const files = new Map([
    ['Apps/Pro/src/App.tsx', "import { Foo } from '../../shared/web'"],
    ['Apps/shared/web/index.tsx', 'export const Foo = 1'],
  ])
  assert.deepEqual(inspect(files).errors, [])
  files.set('Apps/shared/web/index.tsx', "export { Foo } from '../../Pro/src/App'")
  const report = inspect(files)
  assert.equal(report.edges, 2)
  assert.match(report.errors.join('\n'), /Fronteira .*shared/)
  assert.match(report.errors.join('\n'), /Ciclo/)
})

test('identifica alias, require, carga assíncrona e caminho ausente', () => {
  const report = inspect(new Map([
    ['Apps/site/src/page.tsx', "import '@/button'; import('./missing')"],
    ['Apps/site/src/button.tsx', "require('../../api/server')"],
    ['Apps/api/server.js', '// require("../site/src/page")'],
  ]))
  assert.equal(report.edges, 2)
  assert.equal(report.errors.length, 2)
  assert.match(report.errors.join('\n'), /missing/)
  assert.match(report.errors.join('\n'), /Fronteira/)
})

test('750 linhas com ou sem quebra final exigem revisão, sem bloqueio automático', () => {
  const report = inspect(new Map([
    ['a.py', 'a\r\n'.repeat(749)],
    ['b.py', 'b\n'.repeat(750)],
    ['c.py', 'c\n'.repeat(749) + 'c'],
  ]))
  assert.deepEqual(report.reviews, [{ file: 'b.py', lines: 750 }, { file: 'c.py', lines: 750 }])
  assert.deepEqual(report.errors, [])
})

test('permite que o domínio use o núcleo e recusa a dependência inversa', () => {
  const files = new Map([
    ['Apps/api/src/core/http.js', "require('./operating-policy')"],
    ['Apps/api/src/core/operating-policy.js', 'module.exports = {}'],
    ['Apps/api/src/admin/governance.js', "require('../core/operating-policy')"],
  ])
  assert.deepEqual(inspect(files).errors, [])
  files.set('Apps/api/src/core/http.js', "require('../admin/governance')")
  assert.match(inspect(files).errors.join('\n'), /Núcleo da API depende de domínio/)
})
