import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = resolve(process.argv[2] || 'artifacts/google-play')
const guide = readFileSync('.docs/release/google-play.md', 'utf8')
const ids = new Set()
const files = []
const outputs = []
function verify(path, width, height, color) {
  const bytes = readFileSync(join(root, path))
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', path)
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20), bytes[24], bytes[25]],
    [width, height, 8, color], path)
  if (width === 512) assert.ok(bytes.length <= 1024 * 1024, path)
  files.push({ path, width, height, sha256:createHash('sha256').update(bytes).digest('hex') })
}
for (const app of ['Kids', 'Tutors']) {
  const { expo } = JSON.parse(readFileSync('Apps/' + app + '/app.json'))
  const eas = JSON.parse(readFileSync('Apps/' + app + '/eas.json'))
  assert.ok(!ids.has(expo.android.package) && /^[a-z][\w]*(\.[a-z][\w]*)+$/.test(expo.android.package))
  ids.add(expo.android.package)
  assert.ok(Number.isInteger(expo.android.versionCode) && expo.android.versionCode > 0)
  assert.equal(eas.build.production.android.buildType, 'app-bundle')
  assert.equal(eas.build.production.env.EXPO_PUBLIC_FALA_ENV, 'production')
  const section = guide.split('### ' + expo.name + '\n')[1].split('\n##')[0]
  const [short, full] = section.split('**Descrição curta**')[1].split('**Descrição completa**').map(s => s.trim())
  const folder = join(root, app, 'pt-BR')
  for (const [field, content, limit] of [['titulo',expo.name,30],['curta',short,80],['completa',full,4000]]) {
    assert.ok(content && [...content].length <= limit, app + ' · ' + field)
    outputs.push([folder, field + '.txt', content + '\n'])
  }
  verify(app + '/arte/icone.png', 512, 512, 6)
  verify(app + '/arte/destaque.png', 1024, 500, 2)
  verify(app + '/arte/primeiro-plano.png', 1024, 1024, 6)
  const dir = app + '/previas-web'
  const screens = readdirSync(join(root, dir)).sort()
  assert.equal(screens.length, 5, dir)
  for (const file of screens) verify(dir + '/' + file, 1080, 1920, 2)
}
for (const [folder, name, content] of outputs) {
  mkdirSync(folder, { recursive:true })
  writeFileSync(join(folder, name), content, {flag:'wx'})
}
writeFileSync(join(root, 'imagens.json'), JSON.stringify(files, null, 2) + '\n', {flag:'wx'})
writeFileSync(join(root, 'LEIA-ME.md'), guide, {flag:'wx'})
console.log(files.length, 'imagens verificadas e', outputs.length, 'textos de loja gerados em', root)
