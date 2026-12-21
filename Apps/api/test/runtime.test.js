const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, rmSync, chmodSync, symlinkSync } = require('node:fs')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const { randomBytes, randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { execFileSync } = require('node:child_process')
const { Secret, TOTP } = require('otpauth')
const { openDatabase } = require('../src/core/db')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { databasePath, settings } = require('../src/core/runtime')
const { createService } = require('../server')

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'fala-runtime-'))
  const old = { ...process.env }
  t.after(() => {
    process.env = old
    rmSync(dir, { recursive: true, force: true })
  })
  const file = join(dir, 'dados.sqlite')
  process.env = {
    NODE_ENV: 'production',
    FALA_DB_PATH: file,
    FALA_ADMIN_TOTP_SECRET: new Secret({ size: 20 }).base32,
    FALA_MFA_KEY: randomBytes(32).toString('base64url'),
    FALA_ADMIN_JWT_SECRET: randomBytes(32).toString('base64url'),
    FALA_ADMIN_ORIGIN: 'https://admin.example.invalid',
    FALA_CORS_ORIGINS: 'https://app.example.invalid',
  }
  const run = (action) =>
    execFileSync(process.execPath, [require.resolve('../src/core/runtime'), action, '--confirm'], {
      env: process.env,
      stdio: 'pipe',
    })
  run('init')
  return { file, run, dir }
}
test(
  'produção exige estado privado, migração explícita, origens distintas e MFA',
  { skip: process.platform !== 'linux' },
  (t) => {
    const { file, run, dir } = fixture(t)
    assert.equal(databasePath(), file)
    assert.throws(() => run('init'))
    run('migrate')
    chmodSync(file, 0o644)
    assert.throws(() => databasePath())
    chmodSync(file, 0o600)
    const link = join(dir, 'link.sqlite')
    symlinkSync(file, link)
    process.env.FALA_DB_PATH = link
    assert.throws(() => databasePath())
    const db = openDatabase(file)
    assert.throws(() => createService(db, [], settings()), /MFA/)
    db.exec('DELETE FROM schema_migrations WHERE version=(SELECT max(version) FROM schema_migrations)')
    db.close()
    assert.throws(() => openDatabase(file, { migrateSchema: false }), /pendente/)
    for (const [name, value] of Object.entries({
      FALA_ADMIN_ORIGIN: process.env.FALA_CORS_ORIGINS,
      FALA_CORS_ORIGINS: 'http://localhost',
      FALA_ADMIN_TOTP_SECRET: '',
      FALA_ADMIN_JWT_SECRET: '',
      FALA_MFA_KEY: process.env.FALA_ADMIN_JWT_SECRET,
      FALA_DEMO_PASSWORD: 'demo',
    })) {
      const before = process.env[name]
      process.env[name] = value
      assert.throws(settings)
      if (before === undefined) delete process.env[name]
      else process.env[name] = before
    }
  },
)

test(
  'origens isoladas, HTTPS, documentação fechada e estado após reinício',
  { skip: process.platform !== 'linux' },
  async (t) => {
    const { file } = fixture(t)
    const env = settings()
    const account = { email: 'operador@example.invalid', password: randomUUID() }
    let db = openDatabase(file, { migrateSchema: false })
    await bootstrapAdmin(db, account)
    let token
    for (let round = 0; round < 2; round++) {
      const { server, io } = createService(db, [], env)
      try {
        await once(server.listen(0, '127.0.0.1'), 'listening')
        const base = 'http://127.0.0.1:' + server.address().port + '/api'
        const proxy = { 'X-Forwarded-For': '192.0.2.10', 'X-Forwarded-Proto': 'https' }
        const headers = { ...proxy, Origin: env.admin, 'Content-Type': 'application/json' }
        assert.equal((await fetch(base + '/health')).status, 403)
        assert.equal((await fetch(base + '/health', { headers: proxy })).status, 200)
        assert.equal((await fetch(base + '/docs.json', { headers: proxy })).status, 404)
        assert.equal((await fetch(base + '/v1/children', { headers })).status, 403)
        assert.equal(
          (await fetch(base + '/v1/admin/me', { headers: { ...proxy, Origin: env.origins[0] } })).status,
          403,
        )
        assert.equal((await fetch(base + '/v1/admin/me', { headers: proxy })).status, 403)
        if (!round) {
          const otp = new TOTP({ secret: process.env.FALA_ADMIN_TOTP_SECRET }).generate()
          const login = await fetch(base + '/v1/admin/login', {
            method: 'POST',
            headers,
            body: JSON.stringify({ ...account, otp }),
          })
          assert.equal(login.status, 200)
          token = (await login.json()).data.token
        }
        const me = await fetch(base + '/v1/admin/me', {
          headers: { ...headers, Authorization: 'Bearer ' + token },
        })
        assert.equal(me.status, 200)
        assert.equal((await me.json()).data.email, account.email)
      } finally {
        await io.close()
        db.close()
      }
      if (!round) db = openDatabase(file, { migrateSchema: false })
    }
  },
)
