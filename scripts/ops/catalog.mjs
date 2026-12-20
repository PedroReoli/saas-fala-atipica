import { existsSync, readFileSync } from 'node:fs'

export const apps = ['api', 'Kids', 'Tutors', 'Pro', 'site', 'Institution']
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
}

export function platforms(app) {
  if (app === 'api') return ['server']
  if (['Kids', 'Tutors'].includes(app)) return ['web', 'apk', 'aab', 'ios']
  return ['web']
}

export function choices(action) {
  if (action === 'check') return ['repo', ...apps, 'all']
  if (action === 'install') return [...apps, 'all']
  if (['build', 'start'].includes(action)) return apps
  return []
}

export function manifest(app) {
  return JSON.parse(readFileSync(`Apps/${app}/package.json`, 'utf8'))
}

export function parse(args) {
  const [action, app, env, platform] = args
  if (!Object.hasOwn(operations, action)) throw new Error('Operação desconhecida. Use help.')
  const options = choices(action)
  const count = action === 'build' ? 4 : options.length ? 2 : 1
  if (args.length !== count || (options.length && !options.includes(app))) {
    throw new Error('Argumentos inválidos. Confira os exemplos em help.')
  }
  if (action === 'build' && (!Object.hasOwn(environments, env) || !platforms(app).includes(platform))) {
    throw new Error('Ambiente ou plataforma inválidos.')
  }
  return { action, app, env, platform }
}

export function summary({action, app, env, platform}) {
  return [operations[action], app, environments[env] ?? 'Local', platform].filter(Boolean).join(' · ')
}
