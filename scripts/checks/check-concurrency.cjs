const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { once } = require('node:events')
process.env.NODE_ENV = 'test'
const { createService } = require('../../Apps/api/server')
const { openDatabase } = require('../../Apps/api/src/core/db')
const { seed } = require('../../Apps/api/src/seed')

async function check() {
  const dir = mkdtempSync(join(tmpdir(), 'fala-concorrencia-'))
  const password = randomUUID()
  let db, service
  try {
    db = openDatabase(join(dir, 'ensaio.sqlite'))
    await seed(db, password)
    service = createService(db)
    await once(service.server.listen(0, '127.0.0.1'), 'listening')
    const base = 'http://127.0.0.1:' + service.server.address().port + '/api/v1'
    const requests = new Set()
    async function call(path, token, body, status = 200) {
      const response = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      })
      assert.equal(response.status, status)
      const id = response.headers.get('x-request-id')
      assert.ok(id && !requests.has(id))
      requests.add(id)
      return (await response.json()).data
    }
    const login = async (role) =>
      (await call('/login', null, { email: role + '@example.invalid', password })).token
    const kid = await login('kid-1'),
      tutor = await login('tutor-1'),
      foreign = await login('tutor-2')
    requests.clear()
    const path = '/children/child-1/attempts'
    const timings = []
    const start = performance.now()
    const rows = Array.from({ length: 24 }, () => ({
      requestId: randomUUID(),
      game: 'palavras',
      category: 'animais',
      level: 1,
      correct: 2,
      wrong: 1,
      seconds: 10,
      playedAt: new Date().toISOString(),
    }))
    for (let i = 0; i < rows.length; i += 2) {
      await Promise.all(
        Array.from({ length: 8 }, async (_, j) => {
          const before = performance.now()
          if (j < 4) await call(path, kid, rows[i + (j % 2)])
          else await call(path, tutor)
          timings.push(performance.now() - before)
        }),
      )
    }
    const elapsedMs = Math.round(performance.now() - start)
    await call(path, foreign, undefined, 404)
    assert.equal(db.prepare('SELECT count(*) n FROM attempts').get().n, 24)
    const query = db.prepare('SELECT count(*) n FROM audit WHERE request_id=?')
    for (const id of requests) assert.equal(query.get(id).n, 1)
    timings.sort((a, b) => a - b)
    console.log(
      JSON.stringify({
        parallel: 8,
        reads: 48,
        writes: 48,
        uniqueAttempts: 24,
        denied: 1,
        correlated: requests.size,
        elapsedMs,
        p95Ms: Math.ceil(timings[Math.ceil(0.95 * timings.length) - 1]),
      }),
    )
  } finally {
    await service?.io.close()
    db?.close()
    rmSync(dir, { recursive: true, force: true })
  }
}
check().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
