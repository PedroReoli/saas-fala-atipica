import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDatabase } from '../../Apps/api/src/core/db.js'
import { seal, recover, readKey } from './vault.mjs'
test('cópia cifrada verifica origem, integridade, chave e restauração sem sobrescrever', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'fala-vault-'))
  const source = join(root, 'origem.sqlite')
  const original = process.env.FALA_BACKUP_KEY_FILE
  t.after(() => {
    rmSync(root, { recursive: true, force: true })
    if (original === undefined) delete process.env.FALA_BACKUP_KEY_FILE
    else process.env.FALA_BACKUP_KEY_FILE = original
  })
  openDatabase(source).close()
  process.env.FALA_BACKUP_KEY_FILE = join(root, 'key')
  writeFileSync(process.env.FALA_BACKUP_KEY_FILE, randomBytes(32), { mode: 0o600 })
  const key = readKey()
  const { filename } = await seal(source, root, key)
  assert.equal(readdirSync(root).length, 3)
  const bytes = readFileSync(filename)
  assert.equal(bytes.includes('SQLite format'), false)
  assert.ok((await recover(filename, root, key, true)).verified)
  await assert.rejects(recover(filename, root, randomBytes(32)))
  bytes[100] ^= 1
  writeFileSync(filename, bytes)
  await assert.rejects(recover(filename, root, key))
  assert.equal(readdirSync(root).length, 3)
  bytes[100] ^= 1
  writeFileSync(filename, bytes)
  const restored = await recover(filename, root, key)
  assert.notEqual(restored.filename, source)
  assert.equal(restored.counts.auth_sessions, 0)
  await assert.rejects(recover(filename, root, key), /já existe/)
  assert.equal(readdirSync(root).length, 4)
})
