import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { openDatabase } from '../../Apps/api/src/core/db.js'
import { recover } from '../../scripts/ops/vault.mjs'
function fixture(t) {
  const localRoot = mkdtempSync(join(tmpdir(), 'fala-dr-'))
  t.after(() => rmSync(localRoot, { recursive: true, force: true }))
  const remote = mkdtempSync('/dev/shm/fala-dr-')
  t.after(() => rmSync(remote, { recursive: true, force: true }))
  const local = join(localRoot, 'snapshots')
  mkdirSync(local, { mode: 0o700 })
  const source = join(localRoot, 'file.sqlite')
  openDatabase(source).close()
  const key = join(localRoot, 'key')
  writeFileSync(key, randomBytes(32), { mode: 0o600 })
  function invoke(command = 'run', extra = {}, failure) {
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./run.mjs', import.meta.url)), command],
      {
        encoding: 'utf8',
        timeout: 30000,
        env: {
          NODE_NO_WARNINGS: '1',
          FALA_DB_PATH: source,
          FALA_BACKUP_KEY_FILE: key,
          FALA_BACKUP_DIR: local,
          FALA_BACKUP_REMOTE_DIR: remote,
          FALA_BACKUP_MOUNT: '/dev/shm',
          ...extra,
        },
      },
    )
    assert.equal(result.status, failure ? 1 : 0, result.stderr + result.stdout)
    if (!failure) return JSON.parse(result.stdout)
    const message = JSON.parse(result.stderr)
    assert.equal(message.event, 'backup.alert')
    assert.equal(message.phase, failure)
    assert.deepEqual(Object.keys(message), ['event', 'phase', 'at'])
  }
  return { source, key, local, remote, invoke, localRoot }
}
const options = { skip: process.platform !== 'linux' }
test(
  'cópia em outro volume permite recuperação isolada e detecta atraso e perda de arquivo',
  options,
  async (t) => {
    const { source, key, local, remote, invoke, localRoot } = fixture(t)
    const original = readFileSync(source)
    invoke('check', {}, 'freshness')
    assert.equal(invoke().event, 'backup.ok')
    const [name] = readdirSync(remote)
    assert.ok(name.endsWith('.sqlite.enc'))
    const encrypted = readFileSync(join(remote, name))
    assert.ok(!encrypted.includes('SQLite format'))
    assert.deepEqual(encrypted, readFileSync(join(local, name)))
    const restored = await recover(join(remote, name), localRoot, readFileSync(key))
    assert.notEqual(restored.filename, source)
    assert.deepEqual(original, readFileSync(source))
    assert.ok(invoke('check').ageMinutes <= 1)
    const receipt = join(local, 'last-success.json')
    const saved = readFileSync(receipt)
    writeFileSync(receipt, JSON.stringify({ name, timestamp: Date.now() - 27 * 3600000 }))
    invoke('check', {}, 'freshness')
    writeFileSync(receipt, saved)
    assert.equal(invoke('verify').phase, 'restore')
    encrypted[100] ^= 1
    writeFileSync(join(remote, name), encrypted)
    invoke('verify', {}, 'restore')
    rmSync(join(remote, name))
    invoke('check', {}, 'freshness')
  },
)
test(
  'falha fechada sem montagem, concorrência, diretório vinculado e configuração inválida',
  options,
  (t) => {
    const { local, remote, invoke, localRoot } = fixture(t)
    invoke('run', { FALA_BACKUP_KEEP_DAYS: '0' }, 'configuration')
    invoke('run', { FALA_DB_PATH: 'banco' }, 'configuration')
    invoke('run', { FALA_BACKUP_MOUNT: remote }, 'mount')
    assert.equal(readdirSync(local).length, 1)
    assert.equal(readdirSync(remote).length, 0)
    const link = join(localRoot, 'alias')
    symlinkSync(remote, link)
    invoke('run', { FALA_BACKUP_REMOTE_DIR: link }, 'mount')
    invoke('run', { FALA_BACKUP_REMOTE_DIR: join(localRoot, 'ausente') }, 'mount')
    mkdirSync(join(local, '.backup-lock'))
    invoke('run', {}, 'lock')
    assert.equal(readdirSync(remote).length, 0)
    assert.equal(readdirSync(local).filter((n) => n.endsWith('.enc')).length, 3)
  },
)
test('retenção opt-in só remove antigas autenticadas e preserva a cópia anterior', options, (t) => {
  const { local, remote, invoke } = fixture(t)
  const age = new Date(Date.now() - 5 * 86400000)
  invoke()
  const [first] = readdirSync(remote)
  for (const dir of [remote, local]) utimesSync(join(dir, first), age, age)
  invoke()
  assert.equal(readdirSync(remote).length, 2)
  const manual = join(remote, 'manual.enc')
  writeFileSync(manual, 'preservar')
  utimesSync(manual, age, age)
  const result = invoke('run', { FALA_BACKUP_KEEP_DAYS: '2' })
  assert.equal(result.removedRemote, 1)
  assert.equal(result.removedLocal, 1)
  assert.deepEqual(readdirSync(remote).length, 3)
  assert.equal(readFileSync(manual, 'utf8'), 'preservar')
  const old = readdirSync(remote).find((n) => n.endsWith('.sqlite.enc'))
  writeFileSync(join(remote, old), 'corrompido')
  utimesSync(join(remote, old), age, age)
  invoke('run', { FALA_BACKUP_KEEP_DAYS: '2' }, 'retention')
  assert.equal(readFileSync(join(remote, old), 'utf8'), 'corrompido')
})
