import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

function sandbox(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'FalaAtipica banco '))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const path of ['scripts/ops', 'Apps/api/src/core', 'Apps/api/src/seed.js', 'Apps/api/migrations']) {
    cpSync(new URL('../../' + path, import.meta.url), join(cwd, path), { recursive: true })
  }
  function run(args, input = '', expected = 0) {
    const result = spawnSync(process.execPath, ['scripts/ops/index.mjs', ...args], {
      cwd, input, encoding: 'utf8', timeout: 15000, env: { ...process.env, FALA_DEMO_PASSWORD: '' },
    })
    assert.equal(result.status, expected, result.stderr)
    return result
  }
  return { cwd, run }
}

test('prévia pela CLI ou menu, cancelamento e erros não criam banco, diretórios nem log', t => {
  const { cwd, run } = sandbox(t)
  const before = readdirSync(cwd, { recursive: true })
  for (const args of [['database','init'], ['database','seed'], ['backup','create']]) {
    assert.match(run(args).stdout, /Prévia local/)
  }
  const result = run([], '05\n00\n05\n02\n\n10\n01\nn\n10\n02\n00\n')
  assert.match(result.stdout, /Nenhuma cópia local disponível/)
  assert.doesNotMatch(result.stdout, /Execução local/)
  for (const args of [
    ['database','status','--confirm'], ['database','init','s'], ['backup','restore','../a','--confirm'],
    ['backup','restore','--confirm'], ['database','reset','--confirm'], ['backup','create','--confirm','--confirm'],
  ]) run(args, '', 1)
  assert.deepEqual(readdirSync(cwd, { recursive: true }), before)
})

test('menu inicializa, consulta e recupera cópia gerada pela CLI sem sobrescrever o banco', t => {
  const { cwd, run } = sandbox(t)
  const database = join(cwd, 'Apps/api/.local/fala.sqlite')
  assert.match(run([], '05\n02\nsim\n00\n').stdout, /registros por tabela/)
  const log = join(cwd, 'artifacts/operations.jsonl')
  const previous = readFileSync(log, 'utf8')
  assert.match(run(['database', 'status']).stdout, /schema_migrations/)
  assert.equal(readFileSync(log, 'utf8'), previous)
  assert.match(run(['database','seed','--confirm'], '', 1).stderr, /FALA_DEMO_PASSWORD/)
  const original = readFileSync(database)
  run(['backup','create','--confirm'])
  const [name] = readdirSync(join(cwd, 'backups'))
  assert.match(run(['backup','restore',name]).stdout, /Prévia local restore/)
  const files = () => readdirSync(join(cwd, 'Apps/api/.local')).filter(file => file.startsWith('restaurado-'))
  run([], '10\n02\n00\n10\n02\n01\nn\n00\n')
  assert.equal(files().length, 0)
  const restored = run([], '10\n02\n01\ns\n00\n')
  assert.ok(restored.stdout.includes(name))
  assert.match(restored.stdout, /Arquivo verificado/)
  assert.equal(files().length, 1)
  assert.match(run(['backup','restore',name,'--confirm'], '', 1).stderr, /Destino já existe/)
  assert.deepEqual(readFileSync(database), original)
  assert.equal(existsSync(join(cwd, 'artifacts/operation.lock')), false)
  const records = readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  assert.deepEqual(records.map(item => item.result), ['concluída', 'falhou', 'concluída', 'concluída', 'falhou'])
})
