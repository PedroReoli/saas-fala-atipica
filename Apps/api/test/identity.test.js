const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { backup } = require('node:sqlite')
const test = require('node:test')
const { openDatabase, transaction } = require('../src/core/db')
const { prepareUser, createUser, login, authenticate, logout, resetPassword } = require('../src/core/identity')

function database(t, file = ':memory:') {
  const db = openDatabase(file)
  t.after(() => { if (db.isOpen) db.close() })
  return db
}

function directory(t) {
  const dir = mkdtempSync(join(tmpdir(), 'fala-identity-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

function person(id = 'tutor') {
  return {
    id, name: 'Exemplo', email: id + '@example.invalid',
    role: 'tutor', password: randomBytes(24).toString('base64url'),
  }
}

test('migra uma única vez, reabre em disco e recusa histórico alterado', t => {
  const file = join(directory(t), 'test.sqlite')
  const db = database(t, file)
  const versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all()
  assert.equal(versions[0].version, 1)
  db.close()
  const reopened = database(t, file)
  assert.deepEqual(reopened.prepare('SELECT version FROM schema_migrations ORDER BY version').all(), versions)
  reopened.exec("UPDATE schema_migrations SET checksum = 'x' WHERE version = 1")
  reopened.close()
  assert.throws(() => openDatabase(file), /divergem/)
})

test('reverte a unidade completa, impede vínculos órfãos e recusa transações assíncronas', t => {
  const db = database(t)
  const write = () => db.exec("INSERT INTO children VALUES ('c1', 'Exemplo')")
  assert.throws(() => transaction(db, () => {
    write()
    db.exec("INSERT INTO links (user_id, child_id) VALUES ('u1', 'c1')")
  }), /FOREIGN KEY/)
  assert.throws(() => transaction(db, async () => write()), /síncrona/)
  assert.throws(() => transaction(db, () => {
    write()
    return Promise.resolve()
  }), /promessas/)
  assert.equal(db.prepare('SELECT count(*) AS total FROM children').get().total, 0)
  assert.equal(transaction(db, () => 42), 42)
  assert.equal(db.isTransaction, false)
})

test('rejeita papel, nome, senha, e-mail inválido e e-mail duplicado normalizado', async t => {
  const db = database(t)
  const user = person()
  for (const invalid of [{ role: 'admin' }, { name: ' ' }, { email: 'a' }, { password: 'x' }, { password: 'a'.repeat(257) }]) {
    await assert.rejects(createUser(db, { ...user, ...invalid }), TypeError)
  }
  await createUser(db, user)
  await assert.rejects(createUser(db, { ...user, id: 'outro', email: ' ' + user.email.toUpperCase() }), /UNIQUE/)
  assert.throws(() => db.exec("UPDATE users SET role = 'admin'"), /CHECK/)
  assert.equal(await login(db, {}, null), null)
  assert.equal(await login(db, 'ausente@example.invalid', user.password), null)
})

test('sessões opacas independentes, expiração absoluta e saída idempotente', async t => {
  const db = database(t)
  const user = person()
  const profile = await createUser(db, user)
  const first = await login(db, user.email.toUpperCase(), user.password)
  const second = await login(db, user.email, user.password)
  assert.deepEqual(first.user, profile)
  assert.deepEqual(Object.keys(profile).sort(), ['email', 'id', 'name', 'role'])
  assert.notEqual(first.token, second.token)
  assert.equal(Date.parse(first.expiresAt) > Date.now(), true)
  assert.deepEqual(authenticate(db, first.token), profile)
  for (const token of [null, {}, 'invalido', 'A'.repeat(43)]) {
    assert.equal(authenticate(db, token), null)
    assert.equal(logout(db, token), false)
  }
  for (const table of ['users', 'auth_sessions', 'audit', 'login_attempts']) {
    const data = JSON.stringify(db.prepare('SELECT * FROM ' + table).all())
    for (const secret of [first.token, second.token, user.password]) assert.ok(!data.includes(secret))
  }
  assert.equal(logout(db, first.token), true)
  assert.equal(logout(db, first.token), false)
  assert.equal(authenticate(db, first.token), null)
  assert.deepEqual(authenticate(db, second.token), profile)
  db.exec('UPDATE auth_sessions SET created_at = 1, expires_at = 2')
  assert.equal(authenticate(db, second.token), null)
})

test('o limite inclui verificações em andamento e libera acesso após a janela', async t => {
  const db = database(t)
  const user = person()
  await createUser(db, user)
  const tries = Array.from({ length: 5 }, () => login(db, user.email, person().password))
  const blocked = login(db, user.email.toUpperCase(), user.password)
  assert.deepEqual(await Promise.all([...tries, blocked]), Array(6).fill(null))
  assert.equal(db.prepare('SELECT attempts FROM login_attempts').get().attempts, 5)
  db.exec('UPDATE login_attempts SET until_ms = 0')
  assert.ok(await login(db, user.email, user.password))
  assert.equal(db.prepare('SELECT count(*) AS total FROM login_attempts').get().total, 0)
})

test('reset revoga todas as sessões da conta e mantém as demais', async t => {
  const db = database(t)
  const user = person()
  const other = person('outro')
  const next = person().password
  await createUser(db, user)
  await createUser(db, other)
  const a = await login(db, user.email, user.password)
  const b = await login(db, user.email, user.password)
  const c = await login(db, other.email, other.password)
  assert.equal(await resetPassword(db, user.id, next), true)
  assert.equal(authenticate(db, a.token), null)
  assert.equal(authenticate(db, b.token), null)
  assert.equal(authenticate(db, c.token).id, other.id)
  assert.equal(await login(db, user.email, user.password), null)
  assert.ok(await login(db, user.email, next))
  assert.equal(await resetPassword(db, 'ausente', next), false)
})

test('não concede sessão com a chave antiga se a credencial mudar durante a derivação', async t => {
  const db = database(t)
  const user = person()
  await createUser(db, user)
  const pending = login(db, user.email, user.password)
  db.exec("UPDATE users SET password_hash = 'invalidado'")
  assert.equal(await pending, null)
  assert.equal(db.prepare('SELECT count(*) AS total FROM auth_sessions').get().total, 0)
})

test('cópia SQLite restaurada em destino separado preserva conta e vínculo', async t => {
  const dir = directory(t)
  const db = database(t, join(dir, 'original.sqlite'))
  const user = person()
  const profile = await createUser(db, user)
  db.exec("INSERT INTO children VALUES ('c1', 'Exemplo'); INSERT INTO links VALUES ('tutor', 'c1', NULL)")
  const restored = join(dir, 'restored.sqlite')
  await backup(db, restored)
  db.exec('DELETE FROM links')
  const copy = database(t, restored)
  assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.deepEqual(copy.prepare('PRAGMA foreign_key_check').all(), [])
  assert.equal(copy.prepare('SELECT count(*) AS total FROM links').get().total, 1)
  assert.deepEqual((await login(copy, user.email, user.password)).user, profile)
})

test('prepara contas fora da transação e reverte a carga inteira se houver duplicata', async t => {
  const db = database(t)
  const first = person()
  const inserts = await Promise.all([first, { ...first, id: 'duplicata' }].map(prepareUser))
  assert.throws(() => transaction(db, () => inserts.map(insert => insert(db))), /UNIQUE/)
  assert.equal(db.prepare('SELECT count(*) AS total FROM users').get().total, 0)
  assert.equal(db.prepare('SELECT count(*) AS total FROM audit').get().total, 0)
})

test('apenas um escritor por vez e sem leituras intermediárias em outra conexão', t => {
  const file = join(directory(t), 'concurrent.sqlite')
  const db = database(t, file)
  const second = database(t, file)
  second.exec('PRAGMA busy_timeout = 1')
  const count = second.prepare('SELECT count(*) AS total FROM children')
  transaction(db, () => {
    db.exec("INSERT INTO children VALUES ('c1', 'Exemplo')")
    assert.equal(count.get().total, 0)
    assert.throws(() => transaction(second, () => {}), /locked/)
  })
  assert.equal(count.get().total, 1)
  transaction(second, () => second.exec("INSERT INTO children VALUES ('c2', 'Outro')"))
  assert.equal(count.get().total, 2)
})
