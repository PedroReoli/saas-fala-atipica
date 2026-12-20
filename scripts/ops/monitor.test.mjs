import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { alerts, health, windowStats } from './monitor.mjs'

function entry(status = 200, changes = {}) {
  return JSON.stringify({
    at: new Date().toISOString(), requestId: randomUUID(), app: 'unknown', method: 'POST',
    endpoint: '/api/v1/children/:childId/attempts', status, responseTime: '41ms',
    success: status < 400, error: status < 400 ? null : 'HTTP ' + status, ...changes,
  })
}

async function serverFor(t, respond) {
  const server = createServer(respond)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return server.address().port
}

async function run(port, input) {
  const args = [fileURLToPath(new URL('./monitor.mjs', import.meta.url)), String(port)]
  if (input !== undefined) args.push('--logs')
  const child = spawn(process.execPath, args)
  let out = '', err = ''
  child.stdout.on('data', chunk => { out += chunk })
  child.stderr.on('data', chunk => { err += chunk })
  child.stdin.end(input)
  const [code] = await once(child, 'close')
  return { out, err, code }
}

function ok(req, res) {
  assert.equal(req.url, '/api/health')
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify({ status: 'online', timestamp: new Date().toISOString(), uptime: 4 }))
}

test('sonda real em loopback e agregação de um lote sem eco de identificadores', async t => {
  const port = await serverFor(t, ok)
  const line = entry()
  const result = await run(port, ['API local em http://127.0.0.1:' + port + '/api/health', line,
    entry(401, { endpoint: '/api/v1/login' }), entry(200, { method: 'GET' })].join('\r\n'))
  assert.equal(result.code, 0)
  assert.equal(result.err, '')
  const summary = JSON.parse(result.out)
  assert.equal(summary.online, true)
  assert.ok(summary.latencyMs >= 0)
  assert.deepEqual(summary.stats, { requests: 3, invalid: 0, http4xx: 1, http5xx: 0, writes: 1,
    writeFailures: 0, sync: 1, syncFailures: 0, p95Ms: 41 })
  assert.ok(!result.out.includes(JSON.parse(line).requestId))
})

test('alerta local chega ao stderr durante falha controlada, seguido de recuperação', async t => {
  let failed = true
  const port = await serverFor(t, (req, res) => {
    if (failed) res.writeHead(503).end('dado-sintetico')
    else ok(req, res)
  })
  const { code, out, err } = await run(port, [entry(503, { responseTime: '1001ms' }),
    entry(409, { endpoint: '/api/v1/children/:childId/appointments', method: 'PATCH' }),
    entry(200, { text: 'dado-sintetico' }), 'dado-sintetico'.repeat(400)].join('\n'))
  assert.equal(code, 1)
  assert.doesNotMatch(out + err, /dado-sintetico|childId|attempts/)
  assert.equal(err.trim(), 'ALERTA LOCAL · HEALTH, LOG_INVALIDO, HTTP_5XX, P95_ALTO, GRAVACAO, SINCRONIZACAO')
  const { stats } = JSON.parse(out)
  assert.equal(stats.invalid, 2)
  assert.equal(stats.writeFailures, 2)
  assert.equal(stats.syncFailures, 1)
  failed = false
  const restored = await run(port)
  assert.equal(restored.code, 0)
  assert.equal(JSON.parse(restored.out).stats, null)
})

test('sem destinos arbitrários, redirecionamento ou falso positivo com corpo inválido', async t => {
  let calls = 0
  const port = await serverFor(t, (req, res) => {
    if (++calls === 1) res.writeHead(302, { Location: '/outra-rota' }).end()
    else res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"status":"online"}')
  })
  assert.equal((await health(port)).online, false)
  assert.equal(calls, 1)
  assert.equal((await health(port)).online, false)
  for (const invalid of [0, 65536, 'https://externo.invalid']) await assert.rejects(health(invalid))
  assert.equal((await run('1234@externo.invalid')).code, 2)
})

test('campos inválidos, log vazio e p95 pelo método do posto mais próximo', () => {
  const window = windowStats()
  const probe = { online: true, latencyMs: 1000 }
  for (const changes of [{ at: 'x' }, { requestId: 'x' }, { method: 'post' }, { app: 'nome' },
    { endpoint: '/api/v1/children/123/attempts?x=1' }, { status: 599 }, { status: '200' },
    { responseTime: 'NaNms' }, { success: false }, { error: 'texto' }]) window.add(entry(200, changes))
  assert.equal(window.summary().invalid, 10)
  assert.deepEqual(alerts(probe, window.summary()), ['LOG_INVALIDO', 'SEM_AMOSTRA'])
  const clean = windowStats()
  clean.add(entry(200, { responseTime: '2000ms' }))
  for (let i = 0; i < 19; i++) clean.add(entry(200))
  assert.equal(clean.summary().p95Ms, 41)
  assert.deepEqual(alerts(probe, clean.summary()), [])
  assert.deepEqual(alerts({ ...probe, latencyMs: 1001 }, null), ['HEALTH_LENTO'])
})

test('monitor reconhece login administrativo e verifica saúde persistente via loopback', async t => {
  const stats = windowStats()
  stats.add(entry(401, { app: 'admin', endpoint: '/api/v1/admin/login' }))
  assert.equal(stats.summary().invalid, 0)
  assert.equal(stats.summary().writes, 0)
  const port = await serverFor(t, (req, res) => {
    assert.equal(req.headers['x-forwarded-for'], '127.0.0.1')
    assert.equal(req.headers['x-forwarded-proto'], 'https')
    ok(req, res)
  })
  const prior = process.env.FALA_LOCAL_PROXY_CHECK
  process.env.FALA_LOCAL_PROXY_CHECK = '1'
  try {
    assert.equal((await health(port)).online, true)
  } finally {
    if (prior === undefined) delete process.env.FALA_LOCAL_PROXY_CHECK
    else process.env.FALA_LOCAL_PROXY_CHECK = prior
  }
})
