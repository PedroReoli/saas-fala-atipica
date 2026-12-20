import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { openDatabase } from '../../Apps/api/src/core/db.js'
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'fala-history-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const remote = mkdtempSync('/dev/shm/fala-history-')
  t.after(() => rmSync(remote, { recursive: true, force: true }))
  const local = join(dir, 'local')
  mkdirSync(local, { mode: 0o700 })
  const key = join(dir, 'key')
  writeFileSync(key, randomBytes(32), { mode: 0o600 })
  const source = join(dir, 'source.sqlite')
  openDatabase(source).close()
  function add(count) {
    const db = openDatabase(source)
    try {
      db.exec('BEGIN')
      const stmt = db.prepare(
        "INSERT INTO audit(action,resource_id,target_id,request_id) VALUES ('denied.404.get_children_childId','confidencial','dependente',?)",
      )
      for (let i = 0; i < count; i++) stmt.run(randomUUID())
      db.exec('COMMIT')
    } finally {
      db.close()
    }
  }
  function invoke(command = 'run', failure, extra = {}) {
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./run.mjs', import.meta.url)), command],
      {
        encoding: 'utf8',
        timeout: 10000,
        env: {
          NODE_NO_WARNINGS: '1',
          FALA_DB_PATH: source,
          FALA_AUDIT_KEY_FILE: key,
          FALA_AUDIT_STATE_DIR: local,
          FALA_AUDIT_MOUNT: '/dev/shm',
          FALA_AUDIT_REMOTE_DIR: remote,
          ...extra,
        },
      },
    )
    assert.equal(result.status, failure ? 1 : 0, result.stdout + result.stderr)
    if (!failure) return JSON.parse(result.stdout)
    const alert = JSON.parse(result.stderr)
    assert.deepEqual(Object.keys(alert), ['event', 'phase', 'at'])
    assert.equal(alert.event, 'audit.alert')
    assert.equal(alert.phase, failure)
  }
  return { invoke, add, dir, remote, source, local, cursor: join(local, 'cursor.json') }
}
const options = { skip: process.platform !== 'linux' }
test(
  'exporta lotes incrementais sem dados de recursos, retoma sem duplicar e preserva a base',
  options,
  (t) => {
    const { invoke, add, remote, source, cursor } = fixture(t)
    assert.equal(invoke().written, 0)
    add(513)
    const original = readFileSync(source)
    invoke('check', 'pending')
    assert.equal(invoke().written, 513)
    assert.equal(readdirSync(remote).length, 2)
    assert.equal(invoke().written, 0)
    assert.equal(invoke('check').last, 513)
    assert.deepEqual(readFileSync(source), original)
    const saved = readFileSync(cursor)
    add(1)
    assert.equal(invoke().written, 1)
    writeFileSync(cursor, saved)
    invoke('check', 'pending')
    assert.equal(invoke().written, 0)
    assert.equal(invoke('check').last, 514)
    const contents = readdirSync(remote)
      .sort()
      .map((name) => readFileSync(join(remote, name), 'utf8'))
      .join('')
    assert.doesNotMatch(contents, /confidencial|dependente|target_id|resource_id/)
    assert.deepEqual(
      contents
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line).id),
      Array.from({ length: 514 }, (_, i) => i + 1),
    )
  },
)
test('bloqueia restauração antiga e alteração de linha anterior com último evento idêntico', options, (t) => {
  const { invoke, add, dir, source, cursor, remote } = fixture(t)
  add(1)
  const old = join(dir, 'old.sqlite')
  copyFileSync(source, old)
  add(2)
  invoke()
  const saved = readFileSync(cursor)
  invoke('run', 'history', { FALA_DB_PATH: old })
  const db = openDatabase(source)
  db.exec("DROP TRIGGER audit_no_update; UPDATE audit SET resource_id='diverge' WHERE id=1")
  db.close()
  invoke('run', 'history')
  assert.deepEqual(readFileSync(cursor), saved)
  assert.equal(readdirSync(remote).length, 1)
})
test(
  'recusa montagem inválida, adulteração externa, chave trocada e truncamento do destino',
  options,
  (t) => {
    const { invoke, add, dir, remote } = fixture(t)
    add(1)
    invoke('run', 'mount', { FALA_AUDIT_MOUNT: remote })
    invoke()
    const other = join(dir, 'other')
    writeFileSync(other, randomBytes(32), { mode: 0o600 })
    invoke('run', 'history', { FALA_AUDIT_KEY_FILE: other })
    const file = join(remote, readdirSync(remote)[0])
    writeFileSync(file, '{}')
    invoke('run', 'history')
    rmSync(file)
    invoke('run', 'history')
  },
)

test('pseudônimo estável sem expor ator, senha, e-mail ou correlação livre', options, (t) => {
  const { invoke, remote, source } = fixture(t)
  const db = openDatabase(source)
  try {
    db.prepare(
      "INSERT INTO users(id,email,name,role,password_hash) VALUES ('actor-secret','perfil@example.invalid','Privado','tutor','synthetic-secret')",
    ).run()
    const save = db.prepare(
      "INSERT INTO audit(actor_id,action,request_id) VALUES ('actor-secret','login.accepted',?)",
    )
    save.run('texto-livre')
    save.run(randomUUID())
  } finally {
    db.close()
  }
  assert.equal(invoke().written, 2)
  const text = readFileSync(join(remote, readdirSync(remote)[0]), 'utf8')
  assert.doesNotMatch(text, /actor-secret|@example|Privado|synthetic-secret|texto-livre/)
  const [a, b] = text
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  assert.equal(a.subject, b.subject)
  assert.match(a.subject, /^[a-f0-9]{64}$/)
  assert.equal(a.request, null)
  assert.equal(b.request.length, 36)
})
