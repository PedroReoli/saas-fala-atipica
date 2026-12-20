import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prepare } from './prepare.mjs'
import { rehearsal, origins } from './serve.mjs'

const api = fileURLToPath(new URL('../Apps/api/', import.meta.url))
const { io } = createRequire(join(api, 'server.js'))('socket.io-client')
const config = fileURLToPath(new URL('./Caddyfile', import.meta.url))
const tmp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fala-homologacao-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('separa sete saídas da mesma revisão e rejeita mistura, repetição e alteração', (t) => {
  const root = tmp(t)
  const rev = 'a'.repeat(40)
  const paths = ['api', 'Pro', 'Institution', 'Admin', 'Kids', 'Tutors', 'site'].map((app) => {
    const platform = app === 'api' ? 'server' : 'web'
    const path = join(root, [app, '1.0.0', 'staging', platform, rev.slice(0, 12), 'fake'].join('-'))
    mkdirSync(join(path, 'payload'), { recursive: true })
    const hash = createHash('sha256')
    let bytes = 0
    for (const file of app === 'api' ? ['server.js'] : ['app.js', 'index.html']) {
      const data = Buffer.from(app + ' https://127.0.0.1:18443/api')
      writeFileSync(join(path, 'payload', file), data)
      hash.update(JSON.stringify([file, data.length])).update(data)
      bytes += data.length
    }
    writeFileSync(
      join(path, 'manifest.json'),
      JSON.stringify({
        app,
        env: 'staging',
        platform,
        revision: rev,
        version: '1.0.0',
        bytes,
        sha256: hash.digest('hex'),
      }),
    )
    return path
  })
  const out = join(root, 'session')
  assert.throws(() => prepare(resolve('artifacts'), paths, rev), /fora/)
  assert.throws(() => prepare(out, paths.slice(1), rev), /sete/)
  assert.throws(() => prepare(out, paths, 'b'.repeat(40)), /distintos/)
  assert.throws(() => prepare(out, [paths[0], ...paths.slice(0, 6)], rev), /distintos/)
  prepare(out, paths, rev)
  assert.match(readFileSync(join(out, 'public/Admin/index.html'), 'utf8'), /^Admin /)
  assert.match(readFileSync(join(out, 'api/server.js'), 'utf8'), /^api /)
  assert.throws(() => prepare(out, paths, rev), { code: 'EEXIST' })
  writeFileSync(join(paths[0], 'payload/server.js'), 'mudou')
  assert.throws(() => prepare(join(root, 'other'), paths, rev), /alterado/)
})

test(
  'instância sintética restringe ambiente e origens e autentica Socket.IO e administrador',
  { timeout: 30000 },
  async (t) => {
    process.env.NODE_ENV = 'production'
    await assert.rejects(rehearsal(api, 0), /test/)
    process.env.NODE_ENV = 'test'
    const password = randomUUID()
    const adminPassword = randomUUID()
    process.env.FALA_DEMO_PASSWORD = password
    process.env.FALA_ADMIN_PASSWORD = password
    await assert.rejects(rehearsal(api, 0), /distintas/)
    process.env.FALA_ADMIN_PASSWORD = adminPassword
    process.env.FALA_CORS_ORIGINS = 'https://fora.invalid'
    const instance = await rehearsal(api, 0)
    t.after(instance.close)
    assert.equal(instance.address.address, '127.0.0.1')
    assert.equal(process.env.FALA_CORS_ORIGINS, origins.join(','))
    assert.equal(process.env.FALA_DEMO_PASSWORD, undefined)
    const url = 'http://127.0.0.1:' + instance.address.port
    const health = await fetch(url + '/api/health')
    assert.equal((await health.json()).status, 'online')
    assert.equal((await fetch(url + '/api/health', { headers: { Origin: 'https://fora.invalid' } })).status, 403)
    async function login(admin) {
      const origin = admin ? origins[2] : origins[4]
      const result = await fetch(url + (admin ? '/api/v1/admin/login' : '/api/v1/login'), {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: admin ? 'admin@example.invalid' : 'tutor-1@example.invalid',
          password: admin ? adminPassword : password,
        }),
      })
      assert.equal(result.status, 200)
      assert.equal(result.headers.get('access-control-allow-origin'), origin)
      return (await result.json()).data.token
    }
    const token = await login(false)
    const adminToken = await login(true)
    const socket = (credential, origin) =>
      new Promise((resolve) => {
        const connection = io(url, {
          transports: ['websocket'],
          extraHeaders: { Origin: origin },
          auth: { token: credential },
          reconnection: false,
          timeout: 3000,
          forceNew: true,
        })
        const done = (ok) => {
          connection.disconnect()
          resolve(ok)
        }
        connection.once('connect', () => done(true))
        connection.once('connect_error', () => done(false))
      })
    assert.ok(await socket(token, origins[4]))
    assert.equal(await socket(token, 'https://fora.invalid'), false)
    assert.equal(await socket(adminToken, origins[2]), false)
  },
)

test('configuração restringe endereços e separa as raízes web da API', () => {
  const text = readFileSync(config, 'utf8')
  assert.match(text, /bind 127\.0\.0\.1/)
  assert.match(text, /auto_https off/)
  assert.match(text, /admin off/)
  assert.match(text, /reverse_proxy 127\.0\.0\.1:18401/)
  assert.ok(text.includes('/socket.io/*'))
  for (const origin of origins) assert.ok(text.includes(origin + ' {'))
  for (const app of ['Pro', 'Institution', 'Admin', 'Kids', 'Tutors', 'site']) {
    assert.ok(text.includes('root * ./public/' + app + '\n'))
  }
  assert.doesNotMatch(text, /0\.0\.0\.0|tls internal|on_demand|:443 /)
})

test('Caddy valida configuração e certificado de teste sem iniciar o serviço', (t) => {
  const check = spawnSync('caddy', ['version'])
  if (check.error?.code === 'ENOENT') return t.skip('Caddy ausente. Validação obrigatória no destino.')
  assert.equal(check.status, 0)
  const cwd = tmp(t)
  mkdirSync(join(cwd, 'tls'))
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-keyout',
      'tls/local.key',
      '-out',
      'tls/local.crt',
    ],
    { cwd, stdio: 'pipe' },
  )
  execFileSync('caddy', ['validate', '--adapter', 'caddyfile', '--config', config], {
    cwd,
    env: { ...process.env, HOME: cwd, XDG_DATA_HOME: cwd, XDG_CONFIG_HOME: cwd },
  })
})
