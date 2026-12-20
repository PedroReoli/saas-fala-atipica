import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from './catalog.mjs'

const entry = fileURLToPath(new URL('./index.mjs', import.meta.url))
const cli = (args, input = '') => spawnSync(process.execPath, [entry, ...args],
  {input, encoding: 'utf8', timeout: 5000})

test('rejeita opções externas, argumentos extras e plataforma incompatível', () => {
  for (const args of [['__proto__'], ['install','../api'], ['doctor','extra'],
    ['build','api','dev','ios'], ['build','Kids','prod;echo','apk']]) {
    assert.throws(() => parse(args))
  }
})

test('menu permite voltar, cancelar, consultar ajuda e sair sem executar build', () => {
  const result = cli([], '07\n00\n07\n01\n01\n01\nn\n12\n00\n')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /Executar\?/)
  assert.match(result.stdout, /Guia ·/)
  assert.equal(result.stderr, '')
})

test('publicação bloqueada, operações incompletas e entrada desconhecida falham sem criar arquivos', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'Fala Atipica '))
  t.after(() => rmSync(cwd, {recursive: true, force: true}))
  for (const [action, expected] of [
    ['publish', /indisponível/], ['backup', /Argumentos inválidos/],
    ['database', /Argumentos inválidos/], ['inexistente', /desconhecida/],
  ]) {
    const result = spawnSync(process.execPath, [entry, action], { cwd, encoding: 'utf8', timeout: 5000 })
    assert.equal(result.status, 1)
    assert.match(result.stderr, expected)
  }
  assert.equal(existsSync(join(cwd, 'artifacts')), false)
})
