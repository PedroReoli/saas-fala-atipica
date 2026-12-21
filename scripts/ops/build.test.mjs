import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import test from 'node:test'
import { build, listArtifacts, verifyArtifact } from './build.mjs'

function put(file, data) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, data)
}

function setup(t) {
  const cwd = process.cwd()
  const env = { ...process.env }
  const root = mkdtempSync(join(tmpdir(), 'fala build '))
  process.chdir(root)
  t.after(() => {
    process.chdir(cwd)
    for (const key of ['npm_execpath', 'FALA_API_URL_STAGING']) {
      if (env[key] === undefined) delete process.env[key]
      else process.env[key] = env[key]
    }
    rmSync(root, { recursive: true })
  })
  for (const app of ['api', 'site', 'Pro']) put('Apps/' + app + '/package.json', '{"version":"1.2.3"}')
  put('Apps/api/package-lock.json', '{}')
  put('Apps/api/server.js', 'console.log("API")')
  put('Apps/api/migrations/001.sql', 'SELECT 1;')
  put('Apps/api/src/routes.js', 'module.exports = {}')
  for (const name of ['.env', 'src/.env', 'logs/log.json', 'src/logs/log.js', 'src/key.pem']) {
    put('Apps/api/' + name, 'privado')
  }
  for (const args of [['init', '-q'], ['add', '-f', 'Apps'],
    ['-c', 'user.name=Teste', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'base']]) {
    execFileSync('git', args)
  }
  process.env.npm_execpath = join(root, 'npm.cjs')
}

test('pacote inclui somente fontes permitidas, lock e migrações e detecta adulteração', async t => {
  setup(t)
  const target = { app: 'api', env: 'dev', platform: 'server' }
  const path = await build(target)
  const payload = join(path, 'payload')
  assert.deepEqual(readdirSync(payload).sort(), ['migrations', 'package-lock.json', 'package.json', 'server.js', 'src'])
  assert.deepEqual(readdirSync(join(payload, 'src')), ['routes.js'])
  assert.equal(readFileSync(join(payload, 'migrations/001.sql'), 'utf8'), 'SELECT 1;')
  put('artifacts/operations.jsonl', '{}')
  const second = await build(target)
  assert.notEqual(path, second)
  const digest = dir => JSON.parse(readFileSync(join(dir, 'manifest.json'))).sha256
  assert.equal(digest(path), digest(second))
  listArtifacts()
  put(join(payload, 'server.js'), 'console.log("api")')
  assert.throws(listArtifacts, /alterados/)
})

test('site não reaproveita saída anterior e exige verificação após build', async t => {
  setup(t)
  const target = { app: 'site', env: 'dev', platform: 'web' }
  put('Apps/site/out/index.html', 'original')
  for (const code of ['process.exit(2)', 'process.exit(0)', `
    if (process.argv.includes('verify-build')) process.exit(3)
    const fs = require('node:fs')
    fs.mkdirSync('out')
    fs.writeFileSync('out/index.html', 'novo')
    fs.writeFileSync('out/app.js', 'app')
  `]) {
    put('npm.cjs', code)
    await assert.rejects(build(target))
    assert.equal(readFileSync('Apps/site/out/index.html', 'utf8'), 'original')
    assert.deepEqual(readdirSync('artifacts'), [])
  }
})

test('Vite recebe a URL de homologação e grava somente na nova saída', async t => {
  setup(t)
  const target = { app: 'Pro', env: 'staging', platform: 'web' }
  process.env.FALA_API_URL_STAGING = 'http://example.invalid/api'
  await assert.rejects(build(target), /HTTPS/)
  process.env.FALA_API_URL_STAGING = 'https://example.invalid/api/'
  put('npm.cjs', `
    const fs = require('node:fs')
    const out = process.argv.at(-1)
    fs.mkdirSync(out)
    fs.writeFileSync(out + '/index.html', process.env.VITE_API_BASE_URL)
    fs.writeFileSync(out + '/app.js', 'app')
  `)
  const path = await build(target)
  assert.equal(readFileSync(join(path, 'payload/index.html'), 'utf8'), 'https://example.invalid/api')
})

test('destinos nativos e combinações inválidas não iniciam processos', async () => {
  await assert.rejects(build({ app: 'Kids', env: 'dev', platform: 'apk' }), /Android/)
  await assert.rejects(build({ app: 'Tutors', env: 'production', platform: 'ios' }), /Xcode/)
  await assert.rejects(build({ app: '../api', env: 'dev', platform: 'server' }), /inválida/)
})

test('recusa material privado embutido sem imprimir seu conteúdo', async t => {
  setup(t)
  put('Apps/api/server.js', "console.log('-----BEGIN PRIVATE KEY-----')")
  await assert.rejects(build({ app: 'api', env: 'dev', platform: 'server' }), /credencial/)
  assert.deepEqual(readdirSync('artifacts'), [])
})

test('candidata rejeita manifesto alterado e pacote ausente', async t => {
  setup(t)
  const path = await build({ app: 'api', env: 'dev', platform: 'server' })
  const file = join(path, 'manifest.json')
  const original = JSON.parse(readFileSync(file))
  verifyArtifact(path, original)
  put(file, JSON.stringify({ ...original, revision: original.revision.slice(0, 12) + '0'.repeat(28) }))
  assert.throws(() => verifyArtifact(path, original), /divergente/)
  put(file, JSON.stringify({ ...original, env: 'production' }))
  assert.throws(listArtifacts, /alterados/)
  rmSync(path, { recursive: true })
  assert.throws(() => verifyArtifact(path, original), /ENOENT/)
})
