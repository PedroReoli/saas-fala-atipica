import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, readdirSync, rmdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkPort, ports } from './doctor.mjs'

test('a porta da API respeita PORT decimal dentro do intervalo', t => {
  const previous = process.env.PORT
  t.after(() => {
    if (previous === undefined) delete process.env.PORT
    else process.env.PORT = previous
  })
  for (const value of ['0', '-1', '65536', '10e3', '12abc', '']) {
    process.env.PORT = value
    assert.equal(ports.api, 3001)
  }
  process.env.PORT = '18301'
  assert.equal(ports.api, 18301)
})

test('a sondagem respeita um processo ativo e libera a porta após testar', async t => {
  const server = createServer()
  t.after(() => { if (server.listening) server.close() })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()
  assert.equal(await checkPort(port), false)
  assert.ok(server.listening)
  server.close()
  await once(server, 'close')
  assert.equal(await checkPort(port), true)
  assert.equal(await checkPort(port), true)
  assert.equal(await checkPort(0), false)
})

function diagnose(cwd) {
  const module = new URL('./doctor.mjs', import.meta.url)
  return spawnSync(process.execPath, ['--input-type=module', '-e',
    `import { doctor } from ${JSON.stringify(module.href)}; await doctor()`], {
    cwd, encoding: 'utf8', timeout: 15000,
    env: { ...process.env, FALA_API_URL_DEV: 'valor-nao-imprimir', FALA_API_URL_STAGING: '' },
  })
}

test('informa nomes sem expor valores nem exigir configuração de build', () => {
  const result = diagnose(process.cwd())
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /FALA_API_URL_DEV definida/)
  assert.match(result.stdout, /FALA_API_URL_STAGING ausente/)
  assert.doesNotMatch(result.stdout + result.stderr, /valor-nao-imprimir/)
})

test('lockfiles ausentes falham sem gravar no diretório examinado', t => {
  const dir = mkdtempSync(join(tmpdir(), 'fala sem dependencias '))
  t.after(() => rmdirSync(dir))
  const result = diagnose(dir)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Apps\/api\/package-lock\.json/)
  assert.deepEqual(readdirSync(dir), [])
})

for (const app of ['Kids', 'Tutors']) {
  test(`${app} separa APK, distribuição e simulador sem envio à loja`, () => {
    const file = new URL(`../../Apps/${app}/eas.json`, import.meta.url)
    const profiles = JSON.parse(readFileSync(file, 'utf8'))
    assert.equal(profiles.submit, undefined)
    const { development, staging, production } = profiles.build
    assert.equal(development.ios.simulator, true)
    assert.equal(staging.distribution, 'internal')
    assert.equal(staging.android.buildType, 'apk')
    assert.equal(production.android.buildType, 'app-bundle')
    assert.equal(production.ios.simulator, false)
    assert.equal(production.distribution, 'store')
    assert.deepEqual([development, staging, production].map(p => p.environment),
      ['development', 'preview', 'production'])
  })
}
