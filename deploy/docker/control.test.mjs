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
