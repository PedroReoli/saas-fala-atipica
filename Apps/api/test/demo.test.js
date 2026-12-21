const { test } = require('node:test')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { createInterface } = require('node:readline')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')

test('demonstração local inicia com login fictício, seis meses e origens dos aplicativos', async () => {
  const password = randomUUID()
  const processDemo = spawn(process.execPath, [require.resolve('../sandbox/demo')], {
    env: {
      ...process.env,
      PORT: '0',
      NODE_ENV: 'test',
      FALA_DEMO_PASSWORD: password,
      FALA_MFA_KEY: 'invalid',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const exit = once(processDemo, 'exit')
  const timer = setTimeout(() => processDemo.kill('SIGKILL'), 60000)
  try {
    const output = createInterface({ input: processDemo.stdout })
    for await (const line of output) {
      assert.ok(!line.includes(password))
      const base = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
      if (!base) continue
      const headers = { 'content-type': 'application/json', origin: 'http://127.0.0.1:5173' }
      const r = await fetch(base + '/api/v1/login', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: 'pro-1@example.invalid', password }),
      })
      assert.equal(r.status, 200)
      const { data } = await r.json()
      const response = await fetch(base + '/api/v1/children?offset=100', {
        headers: { ...headers, authorization: 'Bearer ' + data.token },
      })
      assert.equal(response.status, 200)
      assert.equal((await response.json()).data.items.length, 1)
      return
    }
    assert.fail('Demonstração não iniciou')
  } finally {
    processDemo.kill()
    await exit
    clearTimeout(timer)
  }
})
