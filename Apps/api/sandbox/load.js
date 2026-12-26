const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { withSandbox } = require('./fixture')

const soak = process.argv[2] === '--soak'
const seconds = soak ? Number(process.argv[3] ?? 600) : 0
if ((!soak && process.argv.length > 2) || process.argv.length > 4 ||
    (soak && (!Number.isInteger(seconds) || seconds < 10 || seconds > 2700))) {
  throw Error('Use --soak com duração de 10 a 2700 segundos.')
}
// Somente uma instância descartável criada por este processo, sem aceitar URL do terminal.
withSandbox({}, async (base) => {
  const headers = { 'Content-Type': 'application/json', 'X-Fala-Sandbox': '1' }
  async function call(path, body, token) {
    const response = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
      headers: { ...headers, ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    })
    assert.equal(response.headers.get('X-Fala-Environment'), 'sandbox')
    assert.ok(response.ok, path + ' HTTP ' + response.status)
    if (response.status !== 204) return response.json()
  }
  await call('/sandbox/reset', { patients: 1000 })
  const credentials = await call('/sandbox/profile/pro-1', {})
  const {
    data: { token },
  } = await call('/api/v1/login', credentials)
  const times = []
  const started = performance.now()
  const parallel = soak ? 4 : 8
  async function read(index) {
    const from = performance.now()
    const offset = (index % 40) * 25
    const page = await call('/api/v1/children?limit=25&offset=' + offset, undefined, token)
    assert.equal(page.data.items.length, 25)
    assert.equal(page.data.offset, offset)
    times.push(performance.now() - from)
  }
  if (soak) {
    // Quatro leituras a cada dois segundos respeitam o limite de 180 por minuto.
    let first = 0
    do {
      await Promise.all(Array.from({ length: parallel }, (_, thread) => read(first + thread)))
      first += parallel
      await delay(2000)
    } while (performance.now() - started < seconds * 1000)
  } else {
    await Promise.all(Array.from({ length: parallel }, async (_, thread) => {
      for (let step = 0; step < 10; step++) await read(thread * 10 + step)
    }))
  }
  times.sort((a, b) => a - b)
  console.log(
    JSON.stringify({
      mode: soak ? 'soak' : 'burst',
      patientsAdded: 1000,
      parallel,
      reads: times.length,
      maxMs: Math.ceil(times.at(-1)),
      p95Ms: Math.ceil(times[Math.ceil(times.length * 0.95) - 1]),
      elapsedMs: Math.ceil(performance.now() - started),
    }),
  )
}, 90000 + seconds * 1000).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
