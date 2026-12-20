import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { verifyArtifact } from '../scripts/ops/build.mjs'

const apps = ['api', 'Admin', 'Pro', 'Institution', 'Kids', 'Tutors', 'site']

export function prepare(destination, paths, revision) {
  if (!destination || !isAbsolute(destination)) throw Error('Indique uma pasta absoluta nova fora do repositório.')
  const parent = relative('.', realpathSync(dirname(destination)))
  if (parent !== '..' && !parent.startsWith('..' + sep) && !isAbsolute(parent))
    throw Error('Crie a pasta fora do repositório.')
  if (paths.length !== apps.length) throw Error('Informe os sete diretórios de artefatos.')
  const packages = new Map()
  for (const path of paths) {
    verifyArtifact(path)
    const data = JSON.parse(readFileSync(join(path, 'manifest.json'), 'utf8'))
    if (data.env !== 'staging' || !apps.includes(data.app) || packages.has(data.app) || data.revision !== revision)
      throw Error('Use somente pacotes de homologação distintos da revisão selecionada.')
    if (data.platform === 'web' && data.app !== 'site') {
      const root = join(path, 'payload')
      const files = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.js'))
      if (!files.some((file) => readFileSync(join(root, file)).includes('https://127.0.0.1:18443/api')))
        throw Error('A URL da API da homologação não foi localizada no pacote ' + data.app)
    }
    packages.set(data.app, { path, data })
  }

  // Diretório inédito. Uma falha não substitui uma homologação anterior.
  mkdirSync(destination, { mode: 0o700 })
  mkdirSync(join(destination, 'tls'), { mode: 0o700 })
  for (const [app, { path }] of packages) {
    const target = app === 'api' ? join(destination, 'api') : join(destination, 'public', app)
    cpSync(join(path, 'payload'), target, { recursive: true, errorOnExist: true, force: false })
  }
  for (const name of ['serve.mjs', 'Caddyfile'])
    copyFileSync(new URL(name, import.meta.url), join(destination, name))
  const manifests = [...packages.values()].map(({ data }) => data)
  writeFileSync(join(destination, 'packages.json'), JSON.stringify(manifests, null, 2) + '\n', { flag: 'wx' })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  if (git('status', '--porcelain')) throw Error('Use uma revisão limpa.')
  prepare(
    process.argv[2],
    process.argv.slice(3).map((path) => resolve(path)),
    git('rev-parse', 'HEAD'),
  )
  console.log('Pasta preparada. Confira os manifestos e valide a configuração antes de iniciar.')
}
