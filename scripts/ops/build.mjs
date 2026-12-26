import { isDeepStrictEqual } from 'node:util'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const readJSON = path => JSON.parse(readFileSync(path, 'utf8'))
const mobile = ['Kids', 'Tutors']

function checkTarget(app, env, platform) {
  if (!['dev', 'staging', 'production'].includes(env)) throw new Error('Ambiente inválido.')
  if (mobile.includes(app) && ['apk', 'aab', 'ios'].includes(platform)) {
    const tools = platform === 'ios' ? 'macOS, Xcode e perfis Apple' : 'JDK, SDK Android e chave de assinatura'
    throw new Error('Build nativo indisponível nesta operação. Requer perfil EAS, ' + tools + ' em infraestrutura autorizada.')
  }
  if (![...mobile, 'site', 'api', 'Pro', 'Institution', 'Admin'].includes(app) ||
      platform !== (app === 'api' ? 'server' : 'web')) {
    throw new Error('Aplicação ou plataforma inválida.')
  }
}

function apiURL(env) {
  const key = 'FALA_API_URL_' + env.toUpperCase()
  const value = process.env[key]?.trim() || (env === 'dev' ? 'http://127.0.0.1:3001/api' : '')
  const url = URL.parse(value)
  if (!url || !['https:', 'http:'].includes(url.protocol) || (env !== 'dev' && url.protocol !== 'https:') ||
      url.username || url.password || url.search || url.hash || !/^\/api\/*$/.test(url.pathname)) {
    throw new Error('Defina ' + key + ' com a origem e /api. Fora de desenvolvimento, use HTTPS.')
  }
  return url.origin + '/api'
}

function run(cwd, args, extra = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd, stdio: 'inherit', timeout: 15 * 60_000,
    env: { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1', NODE_ENV: 'production', ...extra },
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error('Falha na geração ou verificação do pacote (' + (result.signal ?? result.status) + ').')
}

function directory(path) {
  if (!lstatSync(path).isDirectory()) throw new Error('Esperava uma pasta local sem link em ' + path)
}

function packageAPI(source, dest) {
  const allowed = /^(server\.js|admin-init\.js|package(?:-lock)?\.json|(?:config|routes|services|socket|src|utils|migrations|db)\/(?:[\w-]+\/)*[\w.-]+\.(?:[cm]?js|sql))$/
  const files = git('-C', source, 'ls-files', '-z').split('\0')
  for (const file of files) {
    if (!allowed.test(file) || /(^|\/)(logs?|tests?|fixtures|backups?|node_modules|\.[^/]+)(\/|$)/i.test(file)) continue
    const path = join(source, file)
    if (!lstatSync(path).isFile()) throw new Error('Arquivo da API inválido em ' + file)
    mkdirSync(dirname(join(dest, file)), { recursive: true })
    copyFileSync(path, join(dest, file))
  }
  readJSON(join(dest, 'package-lock.json'))
  readJSON(join(dest, 'package.json'))
  run(dest, ['--check', 'server.js'])
}

function web(app, env, source, dest, revision) {
  const npm = process.env.npm_execpath
  if (!mobile.includes(app) && !npm) throw new Error('Execute pelo npm run ops.')
  if (mobile.includes(app)) {
    // Metro pode reutilizar a URL incorporada em uma exportação anterior.
    const tmp = mkdtempSync(join(dirname(dest), 'metro-'))
    const url = apiURL(env)
    try {
      run(source, ['node_modules/expo/bin/cli', 'export', '--platform', 'web', '--max-workers', '1',
        '--output-dir', dest], { EXPO_PUBLIC_FALA_ENV: env, EXPO_PUBLIC_API_BASE_URL: url, EXPO_NO_TELEMETRY: '1', TMPDIR: tmp, TMP: tmp, TEMP: tmp })
      const bundles = readdirSync(dest, { recursive: true }).filter(name => name.endsWith('.js'))
      if (!bundles.some(name => readFileSync(join(dest, name)).includes(url))) {
        throw new Error('O endereço da API configurado não aparece no pacote Expo.')
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true })
    }
  } else if (app !== 'site') {
    run(source, [npm, 'run', 'build', '--', '--outDir', dest], { VITE_FALA_ENV: env, VITE_API_BASE_URL: apiURL(env) })
  } else {
    // Next exporta sempre em out. Devolver a saída anterior mesmo quando a verificação falhar.
    const out = join(source, 'out')
    const previous = join(dirname(dest), 'previous')
    if (lstatSync(out, { throwIfNoEntry: false })) {
      directory(out)
      renameSync(out, previous)
    }
    try {
      run(source, [npm, 'run', 'build'], { FALA_BUILD_REVISION: revision })
      directory(out)
      run(source, [npm, 'run', 'verify-build'])
    } finally {
      if (lstatSync(out, { throwIfNoEntry: false })) renameSync(out, dest)
      if (existsSync(previous)) renameSync(previous, out)
    }
  }
}

function inspect(dest, platform) {
  directory(dest)
  const hash = createHash('sha256')
  let bytes = 0
  const files = readdirSync(dest, { recursive: true, withFileTypes: true })
  const names = []
  for (const file of files) {
    if (!file.isDirectory() && !file.isFile()) throw new Error('Link ou arquivo especial na saída.')
    if (file.isFile()) names.push(relative(dest, join(file.parentPath, file.name)).replaceAll('\\', '/'))
  }
  for (const file of names.sort()) {
    const path = join(dest, file)
    const stat = lstatSync(path)
    if (!stat.isFile() || /^\.env(?:\.|$)|\.(log|pem|key|jks|p12)$/i.test(basename(file))) {
      throw new Error('Saída inválida ou privada no pacote.')
    }
    const data = readFileSync(path)
    if (/\.(js|mjs|cjs|json|html|txt|css|sql)$/i.test(file) &&
        /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:postgres(?:ql)?|mysql):\/\/[^\s/]+:[^\s/]+@|(?:ghp_|github_pat_)[a-zA-Z0-9_]{32,}/.test(data.toString())) {
      throw new Error('Possível credencial no conteúdo do pacote. Revise a saída antes de distribuir.')
    }
    hash.update(JSON.stringify([file, data.length])).update(data)
    bytes += data.length
  }
  const entry = join(dest, platform === 'web' ? 'index.html' : 'server.js')
  if (!lstatSync(entry).isFile() || !lstatSync(entry).size ||
      (platform === 'web' && !names.some(file => /\.js$/.test(file) && lstatSync(join(dest, file)).size))) {
    throw new Error('Saída incompleta.')
  }
  return { bytes, sha256: hash.digest('hex') }
}

function show(path, manifest) {
  console.log(join(path, 'payload'), '·', manifest.bytes, 'bytes · SHA-256', manifest.sha256)
}

export async function build({ app, env, platform }) {
  checkTarget(app, env, platform)
  const source = resolve('Apps', app)
  if (!existsSync(join(source, 'package.json'))) throw new Error('Pacote indisponível para ' + app)
  directory(source)
  const { version } = readJSON(join(source, 'package.json'))
  if (typeof version !== 'string' || !/^\d[\w.+-]*$/.test(version)) throw new Error('Versão inválida.')
  const revision = git('rev-parse', 'HEAD')
  const root = resolve('artifacts')
  mkdirSync(root, { recursive: true })
  directory(root)
  const work = mkdtempSync(join(root, '.build-'))
  const dest = join(work, 'payload')
  try {
    if (app === 'api') packageAPI(source, dest)
    else web(app, env, source, dest, revision)
    const manifest = { app, env, platform, version, revision, ...inspect(dest, platform) }
    writeFileSync(join(work, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
    const path = join(root, [app, version, env, platform, revision.slice(0, 12), work.slice(-6)].join('-'))
    renameSync(work, path)
    show(path, manifest)
    return path
  } finally {
    if (existsSync(work) && !existsSync(join(work, 'previous'))) rmSync(work, { recursive: true })
  }
}

export function verifyArtifact(path, expected) {
  directory(path)
  const file = join(path, 'manifest.json')
  if (!lstatSync(file).isFile()) throw new Error('Manifesto inválido.')
  const manifest = readJSON(file)
  const { app, version, env, platform, revision } = manifest
  checkTarget(app, env, platform)
  const prefix = [app, version, env, platform, revision.slice(0, 12), ''].join('-')
  if (!basename(path).startsWith(prefix) || (expected && !isDeepStrictEqual(expected, manifest))) {
    throw new Error('Manifesto divergente do pacote esperado.')
  }
  const { bytes, sha256 } = inspect(join(path, 'payload'), platform)
  if (manifest.sha256 !== sha256 || manifest.bytes !== bytes) throw new Error('Conteúdo alterado.')
  show(path, manifest)
}

export function listArtifacts() {
  const root = resolve('artifacts')
  if (existsSync(root)) directory(root)
  const names = existsSync(root) ? readdirSync(root).filter(name => /^(api|Pro|Kids|Tutors|site|Institution|Admin)-/.test(name)) : []
  if (!names.length) console.log('Nenhum artefato disponível.')
  const invalid = []
  for (const name of names) {
    const path = join(root, name)
    try {
      verifyArtifact(path)
    } catch {
      invalid.push(name)
    }
  }
  if (invalid.length) throw new Error('Artefatos inválidos ou alterados: ' + invalid.join(', '))
}
