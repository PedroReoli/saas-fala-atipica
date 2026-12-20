// Executar na estação de teste, com as dependências de desenvolvimento da API.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { request } from 'node:https'
import { createRequire } from 'node:module'

const { io } = createRequire(new URL('../Apps/api/server.js', import.meta.url))('socket.io-client')
const ca = readFileSync(process.argv[2])
const origin = 'https://127.0.0.1:8082'
const password = process.env.FALA_DEMO_PASSWORD
if (!password) throw Error('Informe a senha sintética no ambiente do teste.')
delete process.env.FALA_DEMO_PASSWORD

function call(port, path, status, from, body) {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port,
        path,
        ca,
        rejectUnauthorized: true,
        agent: false,
        signal: AbortSignal.timeout(8000),
        method: body ? 'POST' : 'GET',
        headers: { ...(from && { Origin: from }), ...(body && { 'Content-Type': 'application/json' }) },
      },
      (res) => {
        let data = ''
        res.on('error', reject)
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          if (data.length < 32768) data += chunk
        })
        res.on('end', () => {
          if (res.statusCode !== status) return reject(Error('HTTP inesperado em ' + port + path))
          if (from && status === 200 && res.headers['access-control-allow-origin'] !== from)
            return reject(Error('Origem divergente.'))
          resolve(data)
        })
      },
    )
    req.on('error', reject)
    req.end(body ? JSON.stringify(body) : undefined)
  })
}

for (const port of [5173, 5174, 5175, 8081, 8082, 18444]) {
  if (!/<html\b/i.test(await call(port, '/', 200))) throw Error('HTML ausente em ' + port)
}
assert.equal(JSON.parse(await call(18443, '/api/health', 200)).status, 'online')
await call(18443, '/api/docs.json', 403)
await call(18443, '/api/v1/admin/me', 403, origin)
await call(18443, '/api/v1/children', 403, 'https://fora.invalid')
const login = JSON.parse(
  await call(18443, '/api/v1/login', 200, origin, { email: 'tutor-1@example.invalid', password }),
)
const socket = io('https://127.0.0.1:18443', {
  transports: ['websocket'],
  extraHeaders: { Origin: origin },
  ca,
  rejectUnauthorized: true,
  reconnection: false,
  timeout: 8000,
  auth: { token: login.data.token },
})
try {
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve)
    socket.once('connect_error', () => reject(Error('Falha no WebSocket autenticado.')))
  })
  console.log('Seis interfaces, health, bloqueios, login e WSS verificados.')
} finally {
  socket.disconnect()
}
