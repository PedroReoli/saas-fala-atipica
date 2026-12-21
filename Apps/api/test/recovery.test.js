const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const test = require('node:test')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { createBackup, restoreBackup, status } = require('../src/core/maintenance')
const { seed } = require('../src/seed')

function brokenCandidate(dir, version) {
  // O migrador real resolve as migrações em relação ao próprio arquivo.
  const migrations = join(dir, 'candidate/migrations')
  const modulePath = join(dir, 'candidate/src/core/db.js')
  mkdirSync(join(dir, 'candidate/src/core'), { recursive: true })
  copyFileSync(join(__dirname, '../src/core/db.js'), modulePath)
  cpSync(join(__dirname, '../migrations'), migrations, { recursive: true })
  writeFileSync(
    join(migrations, version + '-failure.sql'),
    `
    CREATE TABLE recovery_marker (id INTEGER PRIMARY KEY);
    DELETE FROM attempts;
    INSERT INTO recovery_marker VALUES (1), (1);
  `,
  )
  return require(modulePath).openDatabase
}

async function start(file, password) {
  const db = openDatabase(file)
  let service
  try {
    if (password) await seed(db, password)
    service = createService(db)
    service.server.listen(0, '127.0.0.1')
    await once(service.server, 'listening')
  } catch (error) {
    await service?.io.close()
    db.close()
    throw error
  }
  const base = 'http://127.0.0.1:' + service.server.address().port + '/api'
  async function call(path, token, body, expected = 200) {
    const response = await fetch(base + path, {
      signal: AbortSignal.timeout(10000),
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, expected, path)
    const result = await response.json()
    if (expected !== 200) assert.equal(result.data, undefined)
    return result
  }
  return {
    async health() {
      assert.equal((await call('/health')).status, 'online')
    },
    async api(path, ...args) {
      return (await call('/v1' + path, ...args)).data
    },
    async close() {
      await service.io.close()
      db.close()
      assert.equal(service.server.listening, false)
    },
  }
}

test(
  'reversão local após falha da próxima migração e retomada em cópia separada',
  { timeout: 60000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'fala-recovery-'))
    const source = join(dir, 'active.sqlite')
    const target = join(dir, 'restored')
    const password = randomUUID()
    let service
    t.after(async () => {
      await service?.close()
      rmSync(dir, { recursive: true, force: true })
    })
    mkdirSync(target)
    service = await start(source, password)
    await service.health()
    async function login(id) {
      const result = await service.api('/login', null, { email: id + '@example.invalid', password })
      assert.equal(result.user.id, id)
      return result.token
    }
    const kid = await login('kid-1')
    const tutor = await login('tutor-1')
    const owner = await login('manager-1')
    const recipient = { email: 'pro-2@example.invalid', role: 'pro' }
    const transfer = await service.api('/continuity', tutor, {
      childId: 'child-1', outgoing: 'pro-1', email: recipient.email, consent: true,
    })
    const family = await service.api('/children/child-1/invitations', tutor, recipient)
    const org = await service.api('/organizations/escola-1/invitations', owner, recipient)
    const path = '/children/child-1/attempts'
    const attempt = () =>
      service.api(path, kid, {
        requestId: randomUUID(),
        game: 'palavras',
        category: 'animais',
        level: 1,
        correct: 3,
        wrong: 1,
        seconds: 32,
        playedAt: new Date().toISOString(),
      })
    const control = await attempt()
    const backup = await createBackup(source, dir)
    assert.equal(backup.counts.attempts, 1)
    const migrate = brokenCandidate(dir, backup.version + 1)
    const later = await attempt()
    const before = status(source)
    assert.equal(before.counts.attempts, 2)

    const stoppedAt = performance.now()
    await service.close()
    service = undefined
    assert.throws(() => migrate(source), /UNIQUE constraint failed: recovery_marker.id/)
    assert.deepEqual(status(source), before)
    const original = new DatabaseSync(source, { readOnly: true })
    try {
      assert.equal(
        original.prepare("SELECT 1 FROM sqlite_schema WHERE name='recovery_marker'").get(),
        undefined,
      )
      assert.deepEqual(
        original
          .prepare('SELECT id FROM attempts')
          .all()
          .map((row) => row.id)
          .sort(),
        [control.id, later.id].sort(),
      )
    } finally {
      original.close()
    }

    const restored = await restoreBackup(backup.filename, target)
    assert.equal(restored.version, backup.version)
    assert.deepEqual(restored.revoked, { sessions: 3, invitations: 1, organizationInvitations: 1, transfers: 1 })
    assert.deepEqual(restored.counts, {
      ...backup.counts,
      auth_sessions: 0, session_devices: 0,
      invitations: 0,
      org_invitations: 0,
      care_transfers: 0,
    })
    service = await start(restored.filename)
    await service.health()
    const healthMs = Math.ceil(performance.now() - stoppedAt)
    await service.api(path, tutor, undefined, 401)
    const current = await login('tutor-1')
    const recovered = await service.api(path, current)
    assert.deepEqual(recovered.items, [control])
    assert.equal(recovered.total, 1)
    const readMs = Math.ceil(performance.now() - stoppedAt)
    const pro = await login('pro-2')
    await service.api('/invitations/accept', pro, { code: transfer.code }, 404)
    await service.api('/invitations/accept', pro, { code: family.code }, 404)
    await service.api('/organization-invitations/accept', pro, { code: org.code }, 404)
    await service.api(path, pro, undefined, 404)
    assert.deepEqual(status(source), before)
    assert.deepEqual(status(backup.filename).counts, backup.counts)
    t.diagnostic(`Da parada ao health: ${healthMs} ms. Até login e leitura de controle: ${readMs} ms.`)
    t.diagnostic('Uma rodada posterior ao backup ficou fora da cópia. Ambas foram preservadas na origem.')
  },
)
