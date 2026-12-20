const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, statSync, symlinkSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { basename, join } = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const test = require('node:test')
const { pathToFileURL } = require('node:url')
const { openDatabase } = require('../src/core/db')
const { createBackup, restoreBackup, status } = require('../src/core/maintenance')

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'fala testes '))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('backup com WAL inclui gravações confirmadas e preserva o banco alterado depois', async t => {
  const dir = workspace(t)
  const file = join(dir, 'fala.sqlite')
  const db = openDatabase(file)
  try {
    db.exec(`PRAGMA journal_mode=WAL;
      INSERT INTO children(id,name) VALUES ('a','Perfil A');
      BEGIN IMMEDIATE;
      INSERT INTO children(id,name) VALUES ('b','Perfil B');`)
    const saved = await createBackup(file, dir)
    db.exec('COMMIT')
    assert.equal(saved.counts.children, 1)
    assert.equal(status(file).counts.children, 2)
    if (process.platform !== 'win32') assert.equal(statSync(saved.filename).mode & 0o777, 0o600)
    const recovered = await restoreBackup(saved.filename, dir)
    assert.deepEqual(recovered.counts, saved.counts)
    assert.equal(recovered.version, saved.version)
    const copy = new DatabaseSync(recovered.filename, { readOnly: true })
    try {
      assert.equal(copy.prepare('SELECT name FROM children').get().name, 'Perfil A')
    } finally {
      copy.close()
    }
    const previous = readFileSync(recovered.filename)
    await assert.rejects(restoreBackup(saved.filename, dir), /Destino já existe/)
    assert.deepEqual(readFileSync(recovered.filename), previous)
    assert.equal(status(file).counts.children, 2)
    assert.ok(!readdirSync(dir).some(name => name.startsWith('.snapshot-')))
  } finally {
    db.close()
  }
})

test('corrupção ou referências órfãs bloqueiam a cópia', async t => {
  const dir = workspace(t)
  const file = join(dir, 'fala.sqlite')
  const db = openDatabase(file)
  try {
    const saved = await createBackup(file, dir)
    writeFileSync(saved.filename, 'cópia truncada')
    await assert.rejects(restoreBackup(saved.filename, dir), /Checksum/)
    db.exec("PRAGMA foreign_keys=OFF; INSERT INTO links(user_id,child_id) VALUES ('a','b')")
    await assert.rejects(createBackup(file, dir), /Integridade/)
    assert.deepEqual(readdirSync(dir).sort(), ['fala.sqlite', basename(saved.filename)].sort())
  } finally {
    db.close()
  }
})

test('um SQLite de outro produto não é aceito como base local', async t => {
  const dir = workspace(t)
  const file = join(dir, 'outro.sqlite')
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE exemplo(id INTEGER PRIMARY KEY)')
  db.close()
  await assert.rejects(createBackup(file, dir), /incompatível/)
  assert.deepEqual(readdirSync(dir), ['outro.sqlite'])
})

async function localOps(t) {
  const dir = workspace(t)
  const ops = join(dir, 'scripts/ops/storage.mjs')
  mkdirSync(join(dir, 'scripts/ops'), { recursive: true })
  copyFileSync(join(__dirname, '../../../scripts/ops/storage.mjs'), ops)
  copyFileSync(join(__dirname, '../../../scripts/ops/vault.mjs'), join(dir, 'scripts/ops/vault.mjs'))
  for (const folder of ['src/core', 'migrations']) {
    cpSync(join(__dirname, '..', folder), join(dir, 'Apps/api', folder), { recursive: true })
  }
  copyFileSync(join(__dirname, '../src/seed.js'), join(dir, 'Apps/api/src/seed.js'))
  const { storage } = await import(pathToFileURL(ops).href)
  return { dir, storage }
}

test('prévia sem gravação, rejeição de caminhos e bloqueio de links', async t => {
  const { dir, storage } = await localOps(t)
  const before = readdirSync(dir, { recursive: true })
  await storage('database', ['init'])
  await storage('database', ['seed'])
  await storage('backup', ['create'])
  const name = `fala-${randomUUID()}-${'a'.repeat(64)}.sqlite`
  await storage('backup', ['restore', name])
  for (const invalid of ['../' + name, '/tmp/' + name, 'C:\\' + name, 'x.sqlite']) {
    await assert.rejects(storage('backup', ['restore', invalid, '--confirm']), /nome/)
  }
  await assert.rejects(storage('database', ['init', 'extra', '--confirm']), /inválida/)
  await assert.rejects(storage('database', ['status']), /ausente/)
  assert.deepEqual(readdirSync(dir, { recursive: true }), before)
  symlinkSync(join(dir, 'Apps'), join(dir, 'backups'), 'junction')
  await assert.rejects(storage('backup', ['create', '--confirm']), /links/)
})

test('operações recuperam as relações das famílias sem expor credenciais', async t => {
  const { dir, storage } = await localOps(t)
  const previous = process.env.FALA_DEMO_PASSWORD
  t.after(() => {
    if (previous === undefined) delete process.env.FALA_DEMO_PASSWORD
    else process.env.FALA_DEMO_PASSWORD = previous
  })
  const logs = t.mock.method(console, 'log', () => {})
  await storage('database', ['init', '--confirm'])
  delete process.env.FALA_DEMO_PASSWORD
  await assert.rejects(storage('database', ['seed', '--confirm']), /FALA_DEMO_PASSWORD/)
  process.env.FALA_DEMO_PASSWORD = randomUUID()
  await storage('database', ['seed', '--confirm'])
  const file = join(dir, 'Apps/api/.local/fala.sqlite')
  const { login, authenticate, logout } = require('../src/core/identity')
  const original = new DatabaseSync(file)
  let token, saved
  try {
    token = (await login(original, 'tutor-1@example.invalid', process.env.FALA_DEMO_PASSWORD)).token
    assert.equal(authenticate(original, token).id, 'tutor-1')
    const invite = original.prepare("INSERT INTO invitations VALUES (?, 'child-1', 'tutor-1', 'pro-2', ?, ?)")
    original.prepare(`INSERT INTO org_invitations(digest,org_id,creator,recipient,role,expires_at)
      VALUES (?, 'escola-1', 'manager-1', 'pro-2', 'pro', ?)`).run('a'.repeat(64), new Date(Date.now()+60000).toISOString())
    invite.run('pending', Date.now() + 60000, null)
    invite.run('accepted', Date.now() + 60000, Date.now())
    saved = await storage('backup', ['create', '--confirm'])
    assert.equal(saved.counts.auth_sessions, 1)
    assert.equal(saved.counts.invitations, 2)
    logout(original, token)
    original.exec('DELETE FROM invitations WHERE accepted IS NULL')
  } finally {
    original.close()
  }
  writeFileSync(file, 'falha')
  await assert.rejects(storage('database', ['status']))
  const restored = await storage('backup', ['restore', basename(saved.filename), '--confirm'])
  assert.deepEqual(restored.counts, { ...saved.counts, auth_sessions: 0, invitations: 1, org_invitations: 0 })
  assert.deepEqual(restored.revoked, { sessions: 1, invitations: 1, organizationInvitations: 1 })
  assert.deepEqual(status(saved.filename).counts, saved.counts)
  assert.equal(readFileSync(file, 'utf8'), 'falha')
  const db = new DatabaseSync(restored.filename, { readOnly: true })
  try {
    assert.equal(authenticate(db, token), null)
    assert.equal(db.prepare('SELECT digest FROM invitations').get().digest, 'accepted')
    const query = db.prepare(`SELECT l.child_id FROM users u JOIN links l ON u.id=l.user_id
      WHERE u.id=? AND l.revoked_at IS NULL`)
    for (const n of [1, 2]) {
      for (const role of ['kid', 'tutor', 'pro']) {
        assert.deepEqual(query.all(role + '-' + n).map(row => row.child_id), ['child-' + n])
      }
      assert.deepEqual(query.all('manager-' + n), [])
    }
  } finally {
    db.close()
  }
  assert.ok(!JSON.stringify(logs.mock.calls.map(call => call.arguments)).includes(process.env.FALA_DEMO_PASSWORD))
})

test('falha no segundo vínculo desfaz toda a carga de demonstração', async t => {
  const { seed } = require('../src/seed')
  const dir = workspace(t)
  const db = openDatabase(join(dir, 'fala.sqlite'))
  try {
    db.exec("INSERT INTO children(id,name) VALUES ('child-2','Registro anterior')")
    await assert.rejects(seed(db, randomUUID()), /UNIQUE/)
    for (const table of ['users', 'links']) {
      assert.equal(db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n, 0)
    }
    assert.equal(db.prepare('SELECT name FROM children').get().name, 'Registro anterior')
  } finally {
    db.close()
  }
})
