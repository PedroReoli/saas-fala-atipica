const assert = require('node:assert/strict')
const { withSandbox } = require('./fixture')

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
  const parallel = 8
  await Promise.all(
    Array.from({ length: parallel }, async (_, thread) => {
      for (let step = 0; step < 10; step++) {
        const from = performance.now()
        const offset = ((thread * 10 + step) % 40) * 25
        const page = await call('/api/v1/children?limit=25&offset=' + offset, undefined, token)
        assert.equal(page.data.items.length, 25)
        times.push(performance.now() - from)
      }
    }),
  )
  times.sort((a, b) => a - b)
  console.log(
    JSON.stringify({
      patientsAdded: 1000,
      parallel,
      reads: times.length,
      p95Ms: Math.ceil(times[Math.ceil(times.length * 0.95) - 1]),
      elapsedMs: Math.ceil(performance.now() - started),
    }),
  )
}).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
