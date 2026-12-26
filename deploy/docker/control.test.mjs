import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, statSync, appendFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import control from './control.cjs'
import runtime from '../../Apps/api/src/core/runtime.js'
import { openDatabase } from '../../Apps/api/src/core/db.js'
const { TOTP } = createRequire(import.meta.url)('../../Apps/api/node_modules/otpauth')
test('domínio não aceita caminho, esquema ou diretivas do proxy', () => {
  for (const value of [
    'example.org/path',
    'https://example.org',
    'pro.*',
    'localhost\nheader',
    '../',
    '-corp.br',
  ])
    assert.throws(() => control.configure(value))
})
test('primeira instalação, falhas seguras, cópia cifrada e restauração de ensaio', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fala-install-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const path of ['state/db', 'keys/private', 'vault/private', 'copies/verified'])
    mkdirSync(join(dir, path), { recursive: true, mode: 0o700 })
  const { keys, copies } = control.configure('localhost', dir)
  const credentials = (secret) => ({
    email: 'admin@example.invalid',
    password: randomUUID(),
    code: new TOTP({ secret }).generate(),
  })
  await assert.rejects(control.init(keys, () => ({ code: 'invalid' })))
  await assert.rejects(control.init(keys, (secret) => ({ ...credentials(secret), password: 'x' })))
  assert.equal(existsSync(keys), false)
  await control.init(keys, credentials)
  assert.equal(statSync(keys).mode & 0o777, 0o600)
  control.load(keys)
  const db = openDatabase(runtime.databasePath(), { migrateSchema: false })
  runtime.checkAdmin(db)
  db.close()
  await assert.rejects(control.init(keys, credentials))
  await assert.rejects(control.backup(copies, 'verify'))
  const file = await control.backup(copies)
  assert.equal(await control.backup(copies, 'verify'), file)
  const restored = await control.backup(copies, 'restore-copy')
  assert.ok(existsSync(restored))
  assert.notEqual(restored, runtime.databasePath())
  await assert.rejects(control.backup(copies, 'restore-copy'))
  appendFileSync(file, 'invalid')
  await assert.rejects(control.backup(copies, 'verify'))
  const daily = await control.backup(copies, 'daily')
  assert.ok(existsSync(daily))
  const snapshots = createRequire(import.meta.url)('./snapshots.cjs')
  snapshots.signal(copies,dir)
  assert.equal(Date.parse((await import('node:fs')).readFileSync(join(dir,'verified'),'utf8')), Math.floor(statSync(daily).mtimeMs))
  assert.equal(await control.backup(copies, 'daily'), undefined)
  for (let i = 0; i < 8; i++) await control.backup(copies, 'daily', Date.now() + 2 * 86400000)
  assert.equal(existsSync(daily), false)
  assert.ok(existsSync(file))
})

test('ensaio periódico e recuperação da cópia anterior mesmo após outro backup', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fala-rehearsal-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const name of ['state/db', 'keys/private', 'vault/private', 'copies/verified', 'signals/state'])
    mkdirSync(join(dir, name), { recursive: true, mode: 0o700 })
  const { keys, copies } = control.configure('localhost', dir)
  await control.init(keys, (secret) => ({
    email: 'admin@example.invalid',
    password: randomUUID(),
    code: new TOTP({ secret }).generate(),
  }))
  const { periodic, checkFresh, prepare, checkpoint } = createRequire(import.meta.url)('./rehearsal.cjs')
  const signals = join(dir, 'signals/state')
  const path = await control.backup(copies, 'daily')
  const latest = { path, time: statSync(path).mtimeMs }
  const now = Date.now() + 1
  const hour = 3600000
  assert.equal(await periodic(latest, signals, now), true)
  assert.equal(await periodic(latest, signals, now + hour), false)
  checkFresh(latest, signals, now + 6 * hour)
  assert.throws(() => checkFresh(latest, signals, now + 7 * hour))
  assert.equal(await periodic(latest, signals, now + 6 * hour), true)
  appendFileSync(path, 'corrupt')
  await assert.rejects(periodic(latest, signals, now + 12 * hour))
  assert.throws(() => checkFresh(latest, signals, now + 12 * hour))
  const { localRows } = await import('./rollback.mjs')
  const { DatabaseSync } = await import('node:sqlite')
  const { bootstrapAdmin } = createRequire(import.meta.url)('../../Apps/api/src/core/admin-auth.js')
  const { seal, readKey } = await import('../../scripts/ops/vault.mjs')
  const { readFileSync } = await import('node:fs')
  const old = join(dir, 'legacy.sqlite')
  const legacy = new DatabaseSync(old)
  try {
    legacy.exec('CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, checksum TEXT NOT NULL)')
    for (const row of localRows().filter(row => row.version <= 36)) {
      legacy.exec(readFileSync(join('Apps/api/migrations', row.name), 'utf8'))
      legacy.prepare('INSERT INTO schema_migrations VALUES(?,?,?)').run(row.version, row.name, row.checksum)
    }
    await bootstrapAdmin(legacy, { email: 'legacy@example.invalid', password: randomUUID() })
  } finally {
    legacy.close()
  }
  const legacyCopy = await seal(old, copies, readKey())
  assert.deepEqual(await prepare(copies, legacyCopy.filename), { sourceVersion: 36, targetVersion: localRows().length })
  const check = new DatabaseSync(old, { readOnly: true })
  assert.equal(check.prepare('SELECT max(version) AS version FROM schema_migrations').get().version, 36)
  check.close()
  const before = await control.backup(copies)
  const result = await prepare(copies, before)
  assert.equal(result.sourceVersion, result.targetVersion)
  const later = await control.backup(copies)
  appendFileSync(later, 'corrupt')
  assert.deepEqual(await checkpoint(copies), result)
  const { filename } = await checkpoint(copies, true)
  assert.ok(existsSync(filename))
  assert.notEqual(filename, runtime.databasePath())
  await assert.rejects(checkpoint(copies, true))
  appendFileSync(before, 'corrupt')
  await assert.rejects(checkpoint(copies))
  assert.equal((await import('node:fs')).readdirSync(copies).some(s => s.startsWith('.drill-')), false)
})
