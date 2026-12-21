// Linux, Git com histórico completo, Node 22 e npm. Apenas cópias sintéticas temporárias.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { mkdtempSync, mkdirSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { createRequire } = require('node:module')
const test = require('node:test')

function load(root, revision) {
  const cwd = join(root, revision)
  mkdirSync(cwd)
  const input = execFileSync('git', ['archive', revision + ':Apps/api'])
  execFileSync('tar', ['-xf', '-'], { cwd, input })
  execFileSync('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-fund', '--no-audit'], {
    cwd,
    timeout: 120000,
  })
  const local = createRequire(join(cwd, 'server.js'))
  return {
    ...local('./server'),
    ...local('./src/core/db'),
    ...local('./src/core/maintenance'),
    ...local('./src/seed'),
  }
}

test('retorno à revisão anterior em cópia compatível após migração 006', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fala-retorno-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const old = load(dir, 'fca17491bd422725d40885edbf03559c8c968493')
  const current = load(dir, 'e143462c34a7f2c1895781916213a3494ec57dec')
  const file = join(dir, 'dev.sqlite')
  const password = randomUUID()
  let previousToken
  let stop
  async function exercise(app, filename, version, phase) {
    const db = app.openDatabase(filename)
    let service
    try {
      assert.equal(db.prepare('SELECT max(version) AS n FROM schema_migrations').get().n, version)
      if (phase === 'base') await app.seed(db, password)
      service = app.createService(db)
      await once(service.server.listen(0, '127.0.0.1'), 'listening')
      const url = 'http://127.0.0.1:' + service.server.address().port + '/api'
      async function call(path, body, token, expected = 200) {
        const res = await fetch(url + path, {
          method: body ? 'POST' : 'GET',
          headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(5000),
        })
        assert.equal(res.status, expected)
        return (await res.json()).data
      }
      await call('/health')
      if (phase === 'retorno') t.diagnostic('Health em ' + Math.ceil(performance.now() - stop) + ' ms')
      const path = '/v1/children'
      if (phase === 'retorno') await call(path, undefined, previousToken, 401)
      const { token } = await call('/v1/login', { email: 'tutor-1@example.invalid', password })
      if (phase === 'base') previousToken = token
      const result = await call(path, undefined, token)
      assert.deepEqual(
        result.items.map((c) => c.id),
        ['child-1'],
      )
      if (phase === 'retorno') t.diagnostic('Controle em ' + Math.ceil(performance.now() - stop) + ' ms')
    } finally {
      if (phase === 'nova') stop = performance.now()
      await service?.io.close()
      db.close()
    }
  }
  await exercise(old, file, 5, 'base')
  const backup = await old.createBackup(file, dir)
  await exercise(current, file, 6, 'nova')
  assert.throws(() => old.openDatabase(file), /divergem/)
  const target = join(dir, 'separado')
  mkdirSync(target)
  const restored = await old.restoreBackup(backup.filename, target)
  assert.equal(restored.revoked.sessions, 1)
  await exercise(old, restored.filename, 5, 'retorno')
  assert.equal(current.status(file).version, 6)
})
