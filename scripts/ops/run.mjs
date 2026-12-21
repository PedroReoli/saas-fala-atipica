import { appendFileSync, closeSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { apps, manifest, summary } from './catalog.mjs'

function node(args, cwd = '.') {
  const result = spawnSync(process.execPath, args, {
    cwd, stdio: 'inherit', timeout: 15 * 60_000,
    env: { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1' },
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`Falha em ${cwd} (saída ${result.status ?? result.signal}).`)
}

function npm(app, ...args) {
  if (!process.env.npm_execpath) throw new Error('Execute pelo npm run ops.')
  node([process.env.npm_execpath, ...args], 'Apps/' + app)
}

function check(app) {
  if (app === 'repo') {
    node(['scripts/checks/check-repository.mjs'])
    node(['scripts/checks/check-docs.mjs'])
    const tests = readdirSync('scripts/ops').filter(f => f.endsWith('.test.mjs'))
    node(['--test', 'scripts/checks/mobile-config.test.mjs', ...tests.map(f => 'scripts/ops/' + f)])
    return
  }
  const { scripts } = manifest(app)
  if (scripts.lint) npm(app, 'run', 'lint')
  if (scripts.typecheck) npm(app, 'run', 'typecheck')
  else if (app !== 'api') node(['node_modules/typescript/bin/tsc',
    ...(['Pro', 'Institution', 'Admin'].includes(app) ? ['-b'] : ['--noEmit'])], 'Apps/' + app)
  if (scripts.test) npm(app, 'test')
  else if (app === 'Pro') node(['--test', 'Apps/Pro/tests/endpoints.test.mjs'])
}

function help() {
  console.log(`Use npm run ops -- seguido de uma operação
  doctor | versions | logs | help
  install <app|all>     Reinstala as dependências usando o lockfile
  start <app> | suite   Inicia em loopback. Ctrl+C para encerrar
  database status       Consulta integridade e contagens
  database init [--confirm]  Inicializa ou aplica migrações locais
  database seed [--confirm]  Carrega exemplos com FALA_DEMO_PASSWORD em uma base vazia
  bump <app> <patch|minor|major> [--confirm]  Atualiza manifestos sem fazer commit
  backup create [--confirm]  Gera uma cópia local verificada
  backup seal [--confirm]  Cifra com FALA_BACKUP_KEY_FILE e testa a recuperação
  backup verify <nome> [--confirm]  Recupera em pasta temporária e descarta a cópia
  backup restore <nome> [--confirm]  Recupera em arquivo separado
  Sem --confirm, as operações de escrita acima só mostram uma prévia.
  check <app|repo|all>  Valida um pacote, o repositório ou todos
  build <app> <dev|staging|production> <server|web|apk|aab|ios>
  Exemplo de pacote local sem publicar
  npm run ops -- build api dev server
Aplicações disponíveis · ${apps.join(', ')}
Guia · ${resolve('.docs/operations/operations.md')}`)
}

async function execute(job) {
  const { action, app } = job
  switch (action) {
    case 'help': return help()
    case 'bump': return (await import('./bump.mjs')).bump(job)
    case 'database':
    case 'backup': return (await import('./storage.mjs')).storage(action, job.args)
    case 'doctor': return (await import('./doctor.mjs')).doctor()
    case 'versions':
      for (const name of apps) console.log(name, manifest(name).version)
      return (await import('./build.mjs')).listArtifacts()
    case 'logs':
      try {
        const lines = readFileSync('artifacts/operations.jsonl', 'utf8').trim().split('\n')
        for (const line of lines.slice(-20)) {
          const entry = JSON.parse(line)
          console.log(entry.date, entry.result, entry.operation)
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
        console.log('Nenhuma operação registrada.')
      }
      return
    case 'start':
    case 'suite': return (await import('./start.mjs')).start(app ?? 'all')
    case 'install':
      for (const name of app === 'all' ? apps : [app]) npm(name, 'ci', '--include=dev', '--no-fund')
      return
    case 'check':
      for (const name of app === 'all' ? ['repo', ...apps] : [app]) check(name)
      return
    case 'build': return (await import('./build.mjs')).build(job)
    default: throw new Error('Operação indisponível nesta versão. Nenhuma alteração realizada.')
  }
}

export async function run(job) {
  const operation = summary(job)
  console.log(operation)
  if (!job.confirmed && !['install', 'build', 'check'].includes(job.action)) return execute(job)

  mkdirSync('artifacts', { recursive: true })
  const lock = 'artifacts/operation.lock'
  let fd
  try {
    fd = openSync(lock, 'wx')
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    throw new Error('Já existe uma operação em curso. Confira artifacts/operation.lock.')
  }
  let result = 'falhou'
  try {
    appendFileSync(fd, String(process.pid))
    const output = await execute(job)
    result = 'concluída'
    return output
  } finally {
    closeSync(fd)
    unlinkSync(lock)
    appendFileSync('artifacts/operations.jsonl', JSON.stringify({
      date: new Date().toISOString(), operation, result,
    }) + '\n', { mode: 0o600 })
  }
}
