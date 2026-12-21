import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { once } from 'node:events'
import { randomBytes, randomUUID } from 'node:crypto'
import { request } from 'node:https'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
if (!process.argv[2]) throw Error('Informe o diretório de uma cópia instalada do pacote da API.')
const api = resolve(process.argv[2])
const require = createRequire(join(api, 'server.js'))
const { Secret, TOTP } = require('otpauth')
const { io } = createRequire(resolve('Apps/api/server.js'))('socket.io-client')
execFileSync('caddy', ['version'], { stdio: 'pipe' })
const root = mkdtempSync(join(tmpdir(), 'fala-smoke-'))
const product = 'https://familia.example.invalid',
  admin = 'https://admin.example.invalid'
const env = {
  NODE_ENV: 'production',
  FALA_DB_PATH: join(root, 'teste.sqlite'),
  FALA_ADMIN_TOTP_SECRET: new Secret({ size: 20 }).base32,
  FALA_MFA_KEY: randomBytes(32).toString('base64url'),
  FALA_ADMIN_JWT_SECRET: randomBytes(32).toString('base64url'),
  FALA_CORS_ORIGINS: product,
  FALA_ADMIN_ORIGIN: admin,
  PORT: '19821',
}
const email = 'operator@example.invalid',
  password = randomUUID(),
  familyPassword = randomUUID()
const run = (args, extra = {}) =>
  execFileSync(process.execPath, args, { cwd: api, env: { ...env, ...extra }, stdio: 'pipe' })
let server, proxy, socket
async function stop(child) {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit')
    child.kill('SIGTERM')
    await exit
  }
}
try {
  run(['src/core/runtime.js', 'init', '--confirm'])
  run(['admin-init.js'], { FALA_ADMIN_EMAIL: email, FALA_ADMIN_PASSWORD: password })
  const db = require('./src/core/db').openDatabase(env.FALA_DB_PATH)
  try {
    await require('./src/seed').seed(db, familyPassword)
  } finally {
    db.close()
  }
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
      'local.key',
      '-out',
      'local.crt',
    ],
    { cwd: root, stdio: 'pipe' },
  )
  const ca = readFileSync(join(root, 'local.crt'))
  const config = readFileSync('deploy/production/Caddyfile', 'utf8')
    .split('\nadmin.example.invalid {')[0]
    .replace('admin off', 'admin off\n auto_https off\n default_sni 127.0.0.1')
    .replace('api.example.invalid {', 'https://127.0.0.1:19822 {\n bind 127.0.0.1\n tls local.crt local.key')
    .replace('127.0.0.1:18401', '127.0.0.1:19821')
  assert.ok(
    config.includes('https://127.0.0.1:19822 {') &&
      config.includes('bind 127.0.0.1') &&
      config.includes('auto_https off'),
  )
  assert.ok(!config.includes('.invalid'))
  writeFileSync(join(root, 'Caddyfile'), config)
  proxy = spawn('caddy', ['run', '--config', 'Caddyfile', '--adapter', 'caddyfile'], {
    cwd: root,
    stdio: 'ignore',
    env: { PATH: process.env.PATH, HOME: root, XDG_DATA_HOME: root, XDG_CONFIG_HOME: root },
  })
  function call(path, origin, status, body, token) {
    return new Promise((ok, fail) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: 19822,
          path: '/api/' + path,
          ca,
          agent: false,
          signal: AbortSignal.timeout(5000),
          headers: {
            ...(origin && { Origin: origin }),
            ...(token && { Authorization: 'Bearer ' + token }),
            'Content-Type': 'application/json',
          },
          method: body ? 'POST' : 'GET',
        },
        (res) => {
          let raw = ''
          res.on('data', (chunk) => (raw += chunk))
          res.on('end', () => {
            if (res.statusCode !== status) return fail(Error(path + ' status ' + res.statusCode))
            try {
              ok(raw ? JSON.parse(raw).data : null)
            } catch (err) {
              fail(err)
            }
          })
        },
      )
      req.on('error', fail)
      req.end(body ? JSON.stringify(body) : undefined)
    })
  }
  async function launch() {
    server = spawn(process.execPath, ['server.js'], { cwd: api, env, stdio: 'ignore' })
    for (let n = 0; n < 60; n++) {
      if (server.exitCode !== null || proxy.exitCode !== null) throw Error('Falha ao iniciar os processos')
      try {
        await call('health', null, 200)
        return
      } catch {
        await delay(150)
      }
    }
    throw Error('Sem health')
  }
  await launch()
  await call('docs.json', null, 404)
  await call('v1/admin/me', product, 403)
  await call('v1/admin/login', admin, 401, { email, password })
  const otp = new TOTP({ secret: env.FALA_ADMIN_TOTP_SECRET }).generate()
  const session = await call('v1/admin/login', admin, 200, { email, password, otp })
  await call('v1/login', product, 401, { email: 'pro-1@example.invalid', password: familyPassword })
  const user = await call('v1/login', product, 200, {
    email: 'tutor-1@example.invalid',
    password: familyPassword,
  })
  socket = io('https://127.0.0.1:19822', {
    ca,
    transports: ['websocket'],
    reconnection: false,
    timeout: 5000,
    extraHeaders: { Origin: product },
    auth: { token: user.token },
  })
  await new Promise((ok, fail) => {
    socket.once('connect', ok)
    socket.once('connect_error', fail)
  })
  const closed = once(socket, 'disconnect')
  socket.disconnect()
  await closed
  await stop(server)
  await launch()
  assert.equal((await call('v1/admin/me', admin, 200, undefined, session.token)).email, email)
  await call('v1/admin/logout', admin, 200, {}, session.token)
  await call('v1/admin/me', admin, 401, undefined, session.token)
  console.log('OK · API empacotada, estado privado, TLS, WSS, MFA, origens, reinício, sessão e logout')
} finally {
  socket?.disconnect()
  await stop(server)
  await stop(proxy)
  rmSync(root, { recursive: true, force: true })
}
