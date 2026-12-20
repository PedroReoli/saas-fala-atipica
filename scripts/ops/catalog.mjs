import { increments } from './bump.mjs'
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

export const apps = ['api', 'Kids', 'Tutors', 'Pro', 'site', 'Institution', 'Admin']
  .filter(app => existsSync(`Apps/${app}/package.json`))
export const environments = { dev: 'Desenvolvimento', staging: 'Homologação', production: 'Produção' }
export const operations = {
  doctor: 'Verificar ambiente',
  install: 'Instalar dependências',
  suite: 'Iniciar conjunto de aplicações',
  start: 'Iniciar aplicação individual',
  database: 'Gerenciar banco de dados',
  check: 'Executar testes e validações',
  build: 'Gerar builds',
  versions: 'Consultar versões e artefatos',
  logs: 'Consultar logs e diagnósticos',
  backup: 'Backup e recuperação',
  publish: 'Publicação',
  help: 'Ajuda e documentação',
  bump: 'Atualizar versão do aplicativo',
}

const require = createRequire(import.meta.url)
export const storageLabels = {
  database: {
    status: 'Consultar integridade e contagens',
    init: 'Inicializar ou atualizar o banco local',
    seed: 'Carregar dados de demonstração em uma base vazia',
  },
  backup: {
    create: 'Criar cópia verificada',
    restore: 'Restaurar em arquivo separado',
    seal: 'Criar cópia criptografada e ensaiar restauração',
    verify: 'Testar recuperação em pasta temporária',
  },
}

function validateBackupName(name) {
  return require('../../Apps/api/src/core/maintenance.js').parseBackupName(name.endsWith('.enc') ? name.slice(0,-4) : name)
}

export function localBackups() {
  const dir = new URL('../../backups/', import.meta.url)
  const info = lstatSync(new URL('../../backups', import.meta.url), { throwIfNoEntry: false })
  if (!info) return []
  if (!info.isDirectory()) throw new Error('Verifique a pasta backups. Não use links simbólicos.')
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (!entry.isFile()) return []
    try {
      validateBackupName(entry.name)
    } catch {
      return []
    }
    const file = lstatSync(new URL(entry.name, dir))
    if (!file.isFile() || file.nlink !== 1) return []
    return [{ name: entry.name, date: file.mtime, size: file.size }]
  }).sort((a, b) => b.date - a.date)
}

export function platforms(app) {
  if (app === 'api') return ['server']
  if (['Kids', 'Tutors'].includes(app)) return ['web', 'apk', 'aab', 'ios']
  return ['web']
}

export function choices(action) {
  if (Object.hasOwn(storageLabels, action)) return Object.keys(storageLabels[action])
  if (action === 'check') return ['repo', ...apps, 'all']
  if (action === 'install') return [...apps, 'all']
  if (['build', 'start', 'bump'].includes(action)) return apps
  return []
}

export function manifest(app) {
  return JSON.parse(readFileSync(`Apps/${app}/package.json`, 'utf8'))
}

export function parse(args) {
  const [action, app, env, platform] = args
  if (!Object.hasOwn(operations, action)) throw new Error('Operação desconhecida. Use help.')
  const options = choices(action)
  if (Object.hasOwn(storageLabels, action)) {
    const confirmed = args.at(-1) === '--confirm'
    const expected = (['restore','verify'].includes(app) ? 3 : 2) + Number(confirmed)
    if (!options.includes(app) || args.length !== expected || (confirmed && app === 'status')) {
      throw new Error('Argumentos inválidos. Confira os exemplos em help.')
    }
    if (['restore','verify'].includes(app)) validateBackupName(env)
    return { action, args: args.slice(1), confirmed }
  }
  if (action === 'bump') {
    const confirmed = args.at(-1) === '--confirm'
    if (!options.includes(app) || !Object.hasOwn(increments,env) || args.length !== 3+Number(confirmed)) {
      throw Error('Use bump <app> <patch|minor|major> [--confirm].')
    }
    return {action,app,increment:env,confirmed}
  }
  const count = action === 'build' ? 4 : options.length ? 2 : 1
  if (args.length !== count || (options.length && !options.includes(app))) {
    throw new Error('Argumentos inválidos. Confira os exemplos em help.')
  }
  if (action === 'build' && (!Object.hasOwn(environments, env) || !platforms(app).includes(platform))) {
    throw new Error('Ambiente ou plataforma inválidos.')
  }
  return { action, app, env, platform }
}

export function summary({action, app, env, platform, args, increment}) {
  if (increment) return [operations[action], app, increments[increment]].join(" · ")
  if (args) return [operations[action], storageLabels[action][args[0]], 'Local'].join(' · ')
  return [operations[action], app, environments[env] ?? 'Local', platform].filter(Boolean).join(' · ')
}
