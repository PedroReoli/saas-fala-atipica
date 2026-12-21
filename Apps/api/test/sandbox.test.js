const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdtempSync, writeFileSync, readFileSync, rmSync, readdirSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { withSandbox } = require('../sandbox/fixture')

test('recusa iniciar o executável em produção', () => {
  const result = spawnSync(process.execPath, [require.resolve('../sandbox/start')], {
    env: { ...process.env, NODE_ENV: 'production' },
    encoding: 'utf8',
    timeout: 10000,
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /apenas em desenvolvimento ou teste/)
})

test('Swagger temporário preserva autorização, isola o arquivo e invalida sessões ao zerar', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fala-memory-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'main.sqlite')
  writeFileSync(file, 'não abrir')
  await withSandbox(
    {
      FALA_DB_PATH: file,
      FALA_ADMIN_JWT_SECRET: 'invalid',
      FALA_MFA_KEY: 'invalid',
      FALA_CORS_ORIGINS: 'invalid',
    },
    async (base) => {
      const controls = { 'X-Fala-Sandbox': '1' }
      async function read(path, status = 200, options = {}) {
        const response = await fetch(base + path, options)
        assert.equal(response.status, status, path)
        assert.equal(response.headers.get('x-fala-environment'), 'sandbox')
        assert.equal(response.headers.get('cache-control'), 'no-store')
        if (response.headers.get('content-type')?.includes('application/json')) return response.json()
        await response.text()
      }
      async function login(id) {
        const body = await read('/sandbox/profile/' + id, 200, { method: 'POST', headers: controls })
        const { data } = await read(id === 'admin' ? '/api/v1/admin/login' : '/api/v1/login', 200, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        return { headers: { Authorization: 'Bearer ' + data.token, 'Content-Type': 'application/json' } }
      }
      await read('/api/docs/')
      const spec = await read('/api/docs.json')
      assert.equal(spec.servers[0].url, base)
      assert.ok(spec.paths['/api/v1/children'].post)
      await read('/sandbox/profile/pro-1', 403, { method: 'POST' })
      await read('/sandbox/profile/unknown', 404, { method: 'POST', headers: controls })
      await read('/sandbox/reset', 403, {
        method: 'POST',
        headers: { ...controls, Origin: 'https://example.invalid' },
      })
      await read('/sandbox/reset', 403, { method: 'POST' })
      await read('/socket.io/', 404)
      const pro = await login('pro-1')
      const peer = await login('pro-2')
      const tutor = await login('tutor-1')
      const admin = await login('admin')
      const path = '/api/v1/children'
      const create = { method: 'POST', body: JSON.stringify({ name: 'Cenário descartável' }) }
      await read(path, 403, { ...tutor, ...create })
      await read(path, 400, { ...pro, ...create, body: '{}' })
      const saved = await read(path, 200, { ...pro, ...create })
      const contains = async (options) =>
        (await read(path, 200, options)).data.items.some((row) => row.id === saved.data.id)
      assert.ok(await contains(pro))
      assert.ok(!(await contains(peer)))
      await read('/api/v1/admin/me', 200, admin)
      await read('/sandbox/reset', 204, { method: 'POST', headers: controls })
      await read(path, 401, pro)
      await read('/api/v1/admin/me', 401, admin)
      assert.ok(!(await contains(await login('pro-1'))))
    },
  )
  assert.deepEqual(readdirSync(dir), ['main.sqlite'])
  assert.equal(readFileSync(file, 'utf8'), 'não abrir')
})
