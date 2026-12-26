import { checkServerPackage } from './check-server-package.mjs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import { run as operation } from '../ops/run.mjs'
import { verifyArtifact } from '../ops/build.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const revision = git('rev-parse', 'HEAD')
function clean() {
  if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== revision)
    throw Error('Use uma revisão limpa e estável para identificar a candidata.')
}
clean()
if (!process.env.npm_execpath) throw Error('Execute npm run candidate na raiz.')
process.env.NODE_ENV = 'test'
process.env.FALA_API_URL_DEV = 'http://127.0.0.1:18309/api'
delete process.env.FALA_SITE_ORIGIN
delete process.env.FALA_SYNTHETIC_REPORTS
delete process.env.FALA_REQUIRE_LICENSE
delete process.env.FALA_MFA_KEY
delete process.env.FALA_ADMIN_JWT_SECRET
delete process.env.FALA_ADMIN_TOTP_SECRET
delete process.env.FALA_GOOGLE_CLIENT_ID
delete process.env.VITE_GOOGLE_CLIENT_ID
delete process.env.FALA_CORS_ORIGINS
const run = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit', timeout: 30 * 60_000 })
run(process.env.npm_execpath, 'run', 'ops', '--', 'check', 'all')
run('--test', 'scripts/checks/check-reolicode.test.mjs')
run('scripts/checks/check-reolicode.mjs')
run('scripts/checks/check-concurrency.cjs')
run('scripts/browser/design.cjs')
run('scripts/browser/queue.cjs')
run('scripts/browser/sandbox.cjs')
const packages = []
for (const app of ['api', 'Pro', 'Institution', 'Admin', 'site', 'Kids', 'Tutors']) {
  clean()
  const platform = app === 'api' ? 'server' : 'web'
  const path = await operation({ action: 'build', app, env: 'dev', platform })
  const manifest = JSON.parse(readFileSync(join(path, 'manifest.json'), 'utf8'))
  if (manifest.revision !== revision) throw Error('A revisão da saída não corresponde à candidata.')
  if (platform === 'server') await checkServerPackage(join(path, 'payload'))
  if (platform === 'web') {
    const payload = join(path, 'payload')
    run('scripts/browser/' + app.toLowerCase() + '.cjs', payload)
    const references = process.env.FALA_VISUAL_REFERENCE
    if (references) run('scripts/browser/visual.cjs', 'check', resolve(references), app, payload)
  }
  packages.push({ ...manifest, path: path.slice(resolve('artifacts').length + 1) })
}
const paths = ['Kids', 'Tutors', 'Pro'].map((app) =>
  join('artifacts', packages.find((item) => item.app === app).path, 'payload'),
)
for (const [index, name] of [[0,'collection'],[0,'avatar'],[0,'settings-pin'],[1,'tutor-pin'],[1,'tutors-followup'],[2,'pro-followup'],[2,'pilot']])
  run('scripts/browser/' + name + '.cjs', paths[index])
run('scripts/browser/journey.cjs', ...paths)
clean()
for (const { path, ...manifest } of packages) verifyArtifact(join('artifacts', path), manifest)
const filename = resolve('artifacts', 'candidate-' + revision + '-' + Date.now() + '.json')
writeFileSync(filename, JSON.stringify({ revision, node: process.version, packages }, null, 2) + '\n', {
  flag: 'wx',
})
console.log('Validação local concluída. Manifesto', filename)
