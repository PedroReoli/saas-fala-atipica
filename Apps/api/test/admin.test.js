const assert = require('node:assert/strict')
const { randomBytes, randomUUID, generateKeyPairSync } = require('node:crypto')
const { once } = require('node:events')
const { mkdtempSync, rmSync, readFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const test = require('node:test')
const { TOTP, Secret } = require('otpauth')
const { OAuth2Client } = require('google-auth-library')
const jwt = require('jsonwebtoken')
const { io } = require('socket.io-client')
const { createService } = require('../server')
const { bootstrapAdmin, createAdminAuth, recoverAdmin } = require('../src/core/admin-auth')
const { openDatabase } = require('../src/core/db')
const { createBackup, restoreBackup } = require('../src/core/maintenance')

function env(t, key, value) {
  const old = process.env[key]
  t.after(() => {
    if (old === undefined) delete process.env[key]
    else process.env[key] = old
  })
  if (value === undefined) delete process.env[key]
  else process.env[key] = value
}

async function fixture(t, clientId) {
  env(t, 'FALA_GOOGLE_CLIENT_ID', clientId)
  env(t, 'FALA_CORS_ORIGINS', 'https://admin.example.invalid')
  env(t, 'FALA_ADMIN_JWT_SECRET', randomBytes(32).toString('base64url'))
  const dir = mkdtempSync(join(tmpdir(), 'fala-admin-'))
  const file = join(dir, 'local.sqlite')
  const db = openDatabase(file)
  const service = createService(db)
  const sockets = []
  t.after(async () => {
    sockets.forEach((socket) => socket.close())
    await service.io.close()
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const credentials = { email: 'admin@example.invalid', password: randomUUID() }
  const id = await bootstrapAdmin(db, { ...credentials, googleSub: clientId ? 'subject-1' : undefined })
  service.server.listen(0, '127.0.0.1')
  await once(service.server, 'listening')
  const origin = 'http://127.0.0.1:' + service.server.address().port
  async function call(
    path,
    token,
    body,
    status = 200,
    method = body ? 'POST' : 'GET',
    source = 'http://127.0.0.1:5175',
  ) {
    const response = await fetch(origin + '/api/v1' + path, {
      method,
      headers: {
        origin: source,
        'content-type': 'application/json',
        ...(token ? { authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    const value = await response.json()
    assert.equal(response.status, status, path + ' ' + (value.error?.code ?? ''))
    if (status !== 200) assert.equal(value.data, undefined)
    return value.data
  }
  function socket(token) {
    const connection = io(origin, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    })
    sockets.push(connection)
    return connection
  }
  return { id, db, dir, file, credentials, call, socket }
}

test(
  'sessões administrativas isoladas, bloqueio imediato e auditoria mínima',
  { timeout: 60000 },
  async (t) => {
    const { id, db, dir, file, credentials, call, socket } = await fixture(t)
    await assert.rejects(bootstrapAdmin(db, credentials), /já inicializado/)
    await call('/admin/google', null, { idToken: 'indisponivel' }, 503)
    await call('/admin/login', null, { ...credentials, password: randomUUID() }, 401)
    const { token, user } = await call('/admin/login', null, credentials)
    const claims = jwt.decode(token)
    assert.equal(user.id, id)
    assert.equal(claims.sub, id)
    assert.equal(claims.exp - claims.iat, 900)
    assert.ok(claims.jti && !claims.email)
    await call('/admin/me', token, undefined, 200, 'GET', 'https://admin.example.invalid')
    await call('/admin/me', token, undefined, 403, 'GET', 'https://outro.example.invalid')
    await call('/admin/me', token + 'a', undefined, 401)
    await call('/children', token, undefined, 401)
    await once(socket(token), 'connect_error')
    const form = { email: 'familia@example.invalid', name: 'Família', role: 'tutor', password: randomUUID() }
    await call('/admin/accounts', token, { ...form, role: 'admin' }, 400)
    await call('/admin/accounts', token, { ...form, email: credentials.email.toUpperCase() }, 409)
    const account = await call('/admin/accounts', token, form)
    assert.equal(account.blocked, false)
    assert.equal(account.password, undefined)
    await call('/admin/accounts', token, form, 409)
    const accountPath = '/admin/accounts/' + account.id
    const ordinary = { email: form.email, password: form.password }
    const first = await call('/login', null, ordinary)
    const second = await call('/login', null, ordinary)
    await call('/admin/accounts', first.token, undefined, 401)
    const client = socket(first.token)
    await once(client, 'connect')
    const disconnected = once(client, 'disconnect')
    await call(accountPath, token, { blocked: true, role: 'admin' }, 400, 'PATCH')
    await call('/admin/accounts/' + id, token, { blocked: true }, 404, 'PATCH')
    assert.equal((await call(accountPath, token, { blocked: true }, 200, 'PATCH')).blocked, true)
    await disconnected
    await call('/me', first.token, undefined, 401)
    await call('/me', second.token, undefined, 401)
    await call('/login', null, ordinary, 401)
    assert.equal((await call('/admin/dashboard', token)).blocked, 1)
    await call(accountPath, token, { blocked: false }, 200, 'PATCH')
    await call('/me', first.token, undefined, 401)
    await call('/login', null, ordinary)
    const accounts = await call('/admin/accounts?limit=1&offset=0', token)
    assert.deepEqual(accounts, { items: [account], total: 1, limit: 1, offset: 0 })
    const audit = await call('/admin/audit?limit=100', token)
    assert.ok(audit.items.some((row) => row.action.startsWith('denied.401')))
    assert.ok(audit.items.some((row) => row.action.endsWith('.block') && row.actorId === id))
    for (const row of audit.items)
      assert.deepEqual(Object.keys(row).sort(), ['action', 'actorId', 'createdAt', 'id', 'requestId'])
    for (const secret of [form.email, user.email, form.password, credentials.password, token, first.token])
      assert.ok(!JSON.stringify(audit).includes(secret))
    const cursor = audit.items[1].id
    await call('/admin/dashboard', token)
    const next = await call('/admin/audit?limit=1&beforeId=' + cursor, token)
    assert.deepEqual(next.items, [audit.items[2]])
    await call('/admin/audit?beforeId=0', token, undefined, 400)
    assert.ok(audit.items.find((row) => row.action.endsWith('.block')).requestId)
    const saved = await createBackup(file, dir)
    const restored = await restoreBackup(saved.filename, dir)
    assert.equal(saved.counts.admin_sessions, 1)
    assert.equal(restored.counts.admin_sessions, 0)
    const copy = openDatabase(restored.filename)
    try {
      assert.ok(!createAdminAuth().authenticate(copy, token))
    } finally {
      copy.close()
    }
    await call('/admin/logout', token, {})
    await call('/admin/me', token, undefined, 401)
    assert.equal(db.prepare('SELECT count(*) n FROM admin_sessions').get().n, 0)
  },
)

test('licenças versionadas, paginação e faturamento mensal vigente', async (t) => {
  const { db, credentials, call } = await fixture(t)
  db.exec("INSERT INTO orgs VALUES ('a','Escola A'),('b','Escola B')")
  const { token } = await call('/admin/login', null, credentials)
  const first = await call('/admin/licenses?limit=1', token)
  assert.equal(first.total, 2)
  assert.equal(first.items[0].status, 'none')
  assert.equal((await call('/admin/licenses?offset=1', token)).items[0].orgId, 'b')
  const patch = (id, body, status = 200) => call('/admin/licenses/' + id, token, body, status, 'PATCH')
  const input = {
    plan: 'basic',
    monthlyCents: 10050,
    status: 'active',
    expiresAt: '2099-01-01T00:00:00Z',
    version: 0,
  }
  await patch('a', { ...input, monthlyCents: -1 }, 400)
  await patch('x', input, 404)
  assert.equal((await patch('a', input)).version, 1)
  await patch('a', input, 409)
  assert.equal((await patch('b', { ...input, expiresAt: '2000-01-01T00:00:00Z' })).status, 'expired')
  assert.deepEqual(await call('/admin/dashboard', token), {
    accounts: 0,
    blocked: 0,
    organizations: 2,
    activeLicenses: 1,
    expiredLicenses: 1,
    monthlyCents: 10050,
  })
  await patch('a', { ...input, status: 'suspended', version: 1 })
  assert.equal((await call('/admin/dashboard', token)).monthlyCents, 0)
  db.exec('UPDATE admin_sessions SET expires_at=1')
  await call('/admin/me', token, undefined, 401)
})

test('Google verifica assinatura em biblioteca oficial e exige vínculo e uso único', async (t) => {
  const timestamp = Date.now()
  t.mock.method(Date, 'now', () => timestamp)
  const secret = new Secret({ size: 20 }).base32
  env(t, 'FALA_ADMIN_TOTP_SECRET', secret)
  const otp = new TOTP({ secret }).generate({ timestamp })
  const audience = 'cliente-teste.apps.googleusercontent.com'
  const { call, id, file, dir } = await fixture(t, audience)
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  t.mock.method(OAuth2Client.prototype, 'getFederatedSignonCertsAsync', async () => ({
    certs: { local: publicKey.export({ format: 'pem', type: 'spki' }) },
  }))
  const valid = {
    email_verified: true,
    email: 'admin@example.invalid',
    sub: 'subject-1',
    aud: audience,
    iss: 'https://accounts.google.com',
    exp: Math.floor(Date.now() / 1000) + 300,
  }
  function sign(extra = {}) {
    return jwt.sign({ ...valid, ...extra }, privateKey, { algorithm: 'RS256', keyid: 'local' })
  }
  const exchange = (idToken, status) => call('/admin/google', null, { idToken, otp }, status)
  for (const change of [
    { email_verified: false },
    { email: 'other@example.invalid' },
    { sub: 'unlinked' },
    { aud: 'outro' },
    { iss: 'https://other.example.invalid' },
    { exp: Math.floor(Date.now() / 1000) - 1 },
  ])
    await exchange(sign(change), 401)
  const saved = await createBackup(file, dir)
  const signed = sign()
  await exchange(signed.slice(0, -8) + 'invalido', 401)
  await call('/admin/google', null, { idToken: signed }, 401)
  const accepted = await exchange(signed, 200)
  await exchange(sign({ nonce: randomUUID() }), 401)
  assert.equal(accepted.user.id, id)
  Date.now.mock.mockImplementation(() => timestamp + 30000)
  const nextOtp = new TOTP({ secret }).generate({ timestamp: timestamp + 30000 })
  await call('/admin/google', null, { idToken: signed, otp: nextOtp }, 401)
  Date.now.mock.mockImplementation(() => timestamp)
  await call('/admin/me', accepted.token)
  const restored = await restoreBackup(saved.filename, dir)
  const copy = openDatabase(restored.filename)
  try {
    assert.equal(copy.prepare('SELECT count(*) n FROM google_exchanges').get().n, 0)
    assert.ok(
      copy.prepare('SELECT totp_step FROM admin_accounts').get().totp_step >= Math.floor(timestamp / 30000),
    )
    const redeem = await createAdminAuth().exchange({
      db: copy,
      body: { idToken: signed, otp },
      fail(status) {
        throw new Error('Recusado ' + status)
      },
    })
    assert.throws(redeem, /Recusado 401/)
    assert.equal(copy.prepare('SELECT count(*) n FROM admin_sessions').get().n, 0)
  } finally {
    copy.close()
  }
})

test('configuração recusa origens amplas e chaves inválidas', (t) => {
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  env(t, 'FALA_CORS_ORIGINS', 'https://*.example.invalid')
  assert.throws(() => createService(db), /HTTPS/)
  env(t, 'FALA_ADMIN_JWT_SECRET', 'curta')
  assert.throws(() => createAdminAuth(), /JWT/)
})

test('migração de jogos preserva histórico, unicidade e índice', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const apply = (file) => db.exec(readFileSync(join(__dirname, '../migrations', file), 'utf8'))
    apply('001-core.sql')
    apply('002-activity.sql')
    db.exec(`INSERT INTO users VALUES('kid','kid@example.invalid','Exemplo','kid','invalid');
      INSERT INTO children VALUES('child','Criança');
      INSERT INTO attempts VALUES ('1','child','kid','a','palavras','geral',1,1,0,5,'2026-01-01T00:00:00Z')`)
    apply('007-games.sql')
    assert.equal(db.prepare('SELECT game FROM attempts').get().game, 'palavras')
    const add = db.prepare(
      "INSERT INTO attempts VALUES (?,'child','kid',?,?,'geral',1,1,0,5,'2026-01-01T00:00:00Z')",
    )
    for (const game of [
      'trilha-das-silabas',
      'casa-das-rimas',
      'cesto-das-coisas',
      'antes-e-depois',
      'mapa-dos-bichos',
    ])
      add.run(randomUUID(), randomUUID(), game)
    assert.throws(() => add.run('2', 'a', 'palavras'), /UNIQUE/)
    assert.ok(db.prepare("SELECT 1 FROM sqlite_schema WHERE name='attempts_by_child'").get())
    assert.equal(db.prepare('PRAGMA foreign_key_check').get(), undefined)
  } finally {
    db.close()
  }
})

test('auditoria aceita novos eventos e rejeita alteração, remoção e substituição', (t) => {
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  db.exec("INSERT INTO audit(action) VALUES ('primeiro')")
  assert.throws(() => db.exec("UPDATE audit SET action='outro'"), /append-only/)
  assert.throws(() => db.exec('DELETE FROM audit'), /append-only/)
  assert.throws(() => db.exec("INSERT OR REPLACE INTO audit(id,action) VALUES(1,'outro')"), /append-only/)
  db.exec("INSERT INTO audit(action) VALUES ('segundo')")
  assert.deepEqual(
    db
      .prepare('SELECT action FROM audit ORDER BY id')
      .all()
      .map((row) => row.action),
    ['primeiro', 'segundo'],
  )
})

test('licença opcional restringe expansão e preserva saída, histórico e isolamento', async (t) => {
  env(t, 'FALA_REQUIRE_LICENSE', '1')
  const { db, credentials, call } = await fixture(t)
  const { token } = await call('/admin/login', null, credentials)
  const { createUser, login } = require('../src/core/identity')
  const people = []
  for (const id of ['one', 'two']) {
    const email = id + '@example.invalid'
    const password = randomUUID()
    await createUser(db, { id, name: id, email, password, role: 'manager' })
    people.push((await login(db, email, password)).token)
  }
  const [owner, other] = people
  const { id } = await call('/organizations', owner, { name: 'Escola' })
  const base = '/organizations/' + id
  const body = { name: 'Turma de teste', kind: 'class' }
  const grant = (version, status, expiresAt = '2099-01-01T00:00:00Z') =>
    call(
      '/admin/licenses/' + id,
      token,
      { plan: 'basic', monthlyCents: 10000, status, expiresAt, version },
      200,
      'PATCH',
    )
  await call(base + '/groups', other, body, 404)
  await call(base + '/groups', owner, body, 403)
  await grant(0, 'active')
  const group = await call(base + '/groups', owner, body)
  const invitation = { email: 'two@example.invalid', role: 'manager' }
  const { code } = await call(base + '/invitations', owner, invitation)
  await grant(1, 'suspended')
  await call(base + '/invitations', owner, invitation, 403)
  await call('/organization-invitations/accept', other, { code }, 403)
  assert.equal((await call(base + '/groups', owner)).items[0].id, group.id)
  await grant(2, 'active', '2020-01-01T00:00:00Z')
  await call('/organization-invitations/accept', other, { code }, 403)
  await grant(3, 'active')
  await call('/organization-invitations/accept', other, { code })
  await grant(4, 'suspended')
  await call(base + '/members/two', other, undefined, 200, 'DELETE')
  assert.equal((await call(base + '/members', owner)).items.length, 1)
})

test('TOTP obrigatório nas duas vias, consumo único, troca de chave e bloqueio sem segredo', async (t) => {
  const timestamp = Date.now()
  t.mock.method(Date, 'now', () => timestamp)
  const secret = new Secret({ size: 20 }).base32
  env(t, 'FALA_ADMIN_TOTP_SECRET', secret)
  const { db, credentials, call } = await fixture(t)
  const otp = new TOTP({ secret }).generate({ timestamp })
  const wrong = ((Number(otp) + 1) % 1000000).toString().padStart(6, '0')
  const login = (code, status) => call('/admin/login', null, { ...credentials, otp: code }, status)
  await login(undefined, 401)
  await login(wrong, 401)
  await login('12', 400)
  const { token } = await login(otp, 200)
  await login(otp, 401)
  await call('/admin/me', token)
  assert.equal(db.prepare('SELECT count(*) n FROM admin_sessions').get().n, 1)
  assert.equal(JSON.stringify(db.prepare('SELECT * FROM admin_accounts').get()).includes(secret), false)
  delete process.env.FALA_ADMIN_TOTP_SECRET
  const absent = createAdminAuth()
  assert.ok(!absent.authenticate(db, token))
  const deny = () => {
    throw Error('recusado')
  }
  const attempt = await absent.password({ db, body: credentials, fail: deny })
  assert.throws(attempt, /recusado/)
  process.env.FALA_ADMIN_TOTP_SECRET = 'invalid'
  assert.throws(createAdminAuth, /TOTP/)
  const next = new Secret({ size: 20 }).base32
  process.env.FALA_ADMIN_TOTP_SECRET = next
  const nextCode = new TOTP({ secret: next }).generate({ timestamp })
  const updated = { ...credentials, password: randomUUID() }
  await assert.rejects(recoverAdmin(db, updated, '123'), /inválida/)
  await call('/admin/me', token)
  await recoverAdmin(db, updated, nextCode)
  await assert.rejects(recoverAdmin(db, updated, nextCode), /senha nova/)
  await assert.rejects(recoverAdmin(db, credentials, nextCode), /autenticador/)
  await call('/admin/me', token, undefined, 401)
  await login(otp, 401)
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='admin.recovered'").get().n, 1)
  const renewed = createAdminAuth()
  const same = await renewed.password({ db, body: { ...updated, otp: nextCode }, fail: deny })
  assert.throws(same, /recusado/)
  const later = timestamp + 30000
  Date.now.mock.mockImplementation(() => later)
  db.prepare('DELETE FROM login_attempts').run()
  const ok = await renewed.password({
    db,
    body: { ...updated, otp: new TOTP({ secret: next }).generate({ timestamp: later }) },
    fail: deny,
  })
  assert.ok(renewed.authenticate(db, ok().token))
})

test('licença individual, autorização da família e cinco vagas por criança', { timeout: 90000 }, async (t) => {
  const { db, credentials, call } = await fixture(t)
  const admin = (await call('/admin/login', null, credentials)).token
  const password = randomUUID()
  await require('../src/seed').seed(db, password)
  db.exec("DELETE FROM pro_licenses WHERE pro_id='pro-1'")
  const login = async (id) => (await call('/login', null, { email: id + '@example.invalid', password })).token
  const pro = await login('pro-1')
  const tutor = await login('tutor-1')
  const kid = await login('kid-1')
  const mine = '/pro/license'
  const list = '/admin/pro-licenses'
  const decision = list + '/pro-1'
  const attempts = '/children/child-1/attempts'
  const child = { name: 'Teste' }
  const approve = { verification: 'registry', monthlyCents: 12000, status: 'active', expiresAt: '2099-01-01T00:00:00.000Z', version: 1 }
  await call(mine, null, undefined, 401)
  await call(mine, tutor, {}, 403)
  await call(list, pro, undefined, 401)
  await call(decision, admin, approve, 404, 'PUT')
  assert.equal((await call(mine, pro)).status, 'none')
  assert.equal((await call(mine, pro, {})).status, 'pending')
  assert.equal((await call(mine, pro, {})).version, 1)
  assert.equal((await call(list + '?limit=1', admin)).items[0].proId, 'pro-1')
  await call('/children', pro, child, 403)
  assert.deepEqual((await call('/children', tutor)).items, [])
  await call(attempts, kid, undefined, 404)
  await call(decision, admin, { ...approve, expiresAt: null }, 400, 'PUT')
  assert.equal((await call(decision, admin, approve, 200, 'PUT')).status, 'active')
  await call(decision, admin, approve, 409, 'PUT')
  await call('/children', tutor, child, 403)
  await call('/children', pro, child)
  await call(attempts, tutor)
  await call(attempts, kid)
  await call(decision, admin, { status: 'suspended', expiresAt: null, version: 2 }, 200, 'PUT')
  assert.equal((await call(mine, pro, {})).status, 'suspended')
  for (const actor of [pro, tutor, kid]) await call(attempts, actor, undefined, 404)
  await call(decision, admin, { ...approve, version: 3 }, 200, 'PUT')
  db.exec("UPDATE pro_licenses SET expires_at='2020-01-01T00:00:00.000Z' WHERE pro_id='pro-1'")
  assert.equal((await call(mine, pro)).status, 'expired')
  await call(attempts, kid, undefined, 404)
  assert.equal((await call(mine, pro, {})).version, 5)
  await call(decision, admin, { ...approve, version: 5 }, 200, 'PUT')
  db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='tutor-1'")
  await call(attempts, kid, undefined, 404)
  db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='tutor-1'")
  const { createHash } = require('node:crypto')
  for (let n = 3; n <= 7; n++) {
    const id = 'pro-' + n
    const email = id + '@example.invalid'
    const token = randomBytes(32).toString('base64url')
    db.prepare("INSERT INTO users VALUES (?,?,?,'pro','invalid')").run(id, email, id)
    db.prepare('INSERT INTO auth_sessions VALUES (?,?,?,?)')
      .run(createHash('sha256').update(token).digest('hex'), id, Date.now(), Date.now() + 60000)
    const { code } = await call('/children/child-1/invitations', tutor, { email, role: 'pro' })
    await call('/invitations/accept', token, { code }, 403)
    db.prepare("INSERT INTO pro_licenses VALUES (?,'active',?,1)").run(id, approve.expiresAt)
    await call('/invitations/accept', token, { code }, n === 7 ? 409 : 200)
    if (n === 7) {
      await call('/children/child-1/links/pro-3', tutor, undefined, 200, 'DELETE')
      await call('/invitations/accept', token, { code })
    }
  }
  assert.equal((await call('/children/child-1/contacts', tutor)).items.length, 5)
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='put_admin_pro-licenses_proId.active'").get().n, 3)
})

test('migração 013 exige reconciliação de equipes legadas e não aprova por conta própria', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const apply = (file) => db.exec(readFileSync(join(__dirname, '../migrations', file), 'utf8'))
    apply('001-core.sql')
    db.exec("INSERT INTO children VALUES ('a','Perfil')")
    for (let n = 1; n <= 6; n++) {
      db.prepare("INSERT INTO users VALUES (?,?,?,'pro','invalid')").run(String(n), n + '@example.invalid', String(n))
      db.prepare("INSERT INTO links VALUES (?,'a',NULL)").run(String(n))
    }
    db.exec('BEGIN')
    assert.throws(() => apply('013-pro-licenses.sql'), /size<=5/)
    db.exec("ROLLBACK; UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='6'")
    apply('013-pro-licenses.sql')
    assert.equal(db.prepare('SELECT count(*) n FROM links').get().n, 6)
    assert.equal(db.prepare('SELECT count(*) n FROM pro_licenses').get().n, 0)
  } finally {
    db.close()
  }
})

test('verificação, competência, isolamento e baixa manual de faturas', { timeout: 90000 }, async (t) => {
  const { db, credentials, call } = await fixture(t)
  const admin = (await call('/admin/login', null, credentials)).token
  const password = randomUUID()
  await require('../src/seed').seed(db, password)
  const login = async id => (await call('/login', null, { email: id + '@example.invalid', password })).token
  const pro = await login('pro-1')
  const other = await login('pro-2')
  const path = '/admin/pro-licenses/pro-1'
  const invoices = path + '/invoices'
  const proposal = { status: 'active', version: 1, expiresAt: '2099-12-31T23:59:59.999Z', monthlyCents: 12345 }
  await call(path, admin, proposal, 400, 'PUT')
  const body = { ...proposal, verification: 'education' }
  await call(path, admin, { ...body, monthlyCents: 1.5 }, 400, 'PUT')
  await call(path, admin, { ...body, verification: 'unverified' }, 400, 'PUT')
  const saved = await call(path, admin, body, 200, 'PUT')
  assert.equal(saved.verification, 'education')
  assert.ok(saved.checkedAt)
  const issue = { version: 2, due: '2099-01-01' }
  await call(invoices, pro, issue, 401)
  await call(invoices, admin, { ...issue, cents: 1 }, 400)
  await call(invoices, admin, { ...issue, due: '2000-01-01' }, 400)
  await call(invoices, admin, { ...issue, version: 1 }, 409)
  const receipt = await call(invoices, admin, issue)
  assert.equal(receipt.cents, 12345)
  await call(invoices, admin, { ...issue, due: '2099-01-21' }, 409)
  assert.equal((await call('/pro/invoices', other)).items.length, 0)
  await call('/pro/invoices?proId=pro-1', other, undefined, 400)
  assert.deepEqual((await call('/pro/invoices', pro)).items, [receipt])
  const pay = { action: 'paid' }
  const uri = invoices + '/' + receipt.id
  await call(uri.replace('pro-1', 'pro-2'), admin, pay, 409, 'PATCH')
  assert.equal((await call(uri, admin, pay, 200, 'PATCH')).state, 'paid')
  await call(uri, admin, pay, 409, 'PATCH')
  await call(path, admin, { ...body, monthlyCents: 135, version: 2 }, 200, 'PUT')
  assert.equal((await call('/pro/invoices', pro)).items[0].cents, 12345)
  const next = await call(invoices, admin, { version: 3, due: '2099-02-01' })
  db.prepare("UPDATE pro_invoices SET due='2000-02-01' WHERE id=?").run(next.id)
  assert.equal((await call('/pro/license', pro)).overdueCents, 135)
  assert.equal((await call(invoices + '?limit=1&offset=1', admin)).items[0].state, 'overdue')
  await call(invoices + '/' + next.id, admin, { action: 'void' }, 200, 'PATCH')
  assert.equal((await call('/pro/license', pro)).overdueCents, 0)
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE resource_id=? AND target_id='pro-1' AND action LIKE '%.paid'").get(receipt.id).n, 1)
})

test('migração comercial suspende concessão antiga sem inventar verificação', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const apply = file => db.exec(readFileSync(join(__dirname, '../migrations', file), 'utf8'))
    apply('001-core.sql')
    apply('008-admin.sql')
    apply('013-pro-licenses.sql')
    db.exec(`INSERT INTO users VALUES ('p','p@example.invalid','Teste','pro','invalid');
      INSERT INTO pro_licenses VALUES ('p','active','2099-01-01T00:00:00.000Z',3)`)
    assert.equal(db.prepare('SELECT count(*) n FROM licensed_pros').get().n, 1)
    apply('014-commerce.sql')
    assert.equal(db.prepare('SELECT count(*) n FROM licensed_pros').get().n, 0)
    assert.equal(db.prepare('SELECT count(*) n FROM pro_terms').get().n, 0)
    const row = db.prepare('SELECT * FROM pro_licenses').get()
    assert.deepEqual({ ...row }, { pro_id: 'p', status: 'suspended', version: 4, expires_at: null })
  } finally {
    db.close()
  }
})

test('autenticador PRO e gestor, revalidação, rotação e recuperação sem reativar chave', async (t) => {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const admin = new TOTP({ secret: new Secret({ size: 20 }) })
  const current = (factor) => factor.generate({ timestamp: now })
  env(t, 'FALA_ADMIN_TOTP_SECRET', admin.secret.base32)
  env(t, 'FALA_MFA_KEY', randomBytes(32).toString('base64url'))
  const { db, credentials, call, file, dir } = await fixture(t)
  const { token } = await call('/admin/login', null, { ...credentials, otp: current(admin) })
  for (const role of ['tutor', 'manager', 'pro']) {
    const body = { email: role + '@example.invalid', password: randomUUID() }
    const { id } = await call('/admin/accounts', token, { ...body, role, name: 'Teste' })
    const path = '/admin/accounts/' + id + '/authenticator'
    const provision = (status = 200) => call(path, token, { otp: current(admin), verified: true }, status)
    if (role === 'tutor') {
      await provision(404)
      await call('/login', null, body)
      continue
    }
    await call('/login', null, body, 401)
    await call(path, null, { otp: current(admin), verified: true }, 401)
    await call(path, token, { otp: current(admin), verified: false }, 400)
    await provision(409)
    now += 30000
    const state = async () => (await call('/admin/accounts', token)).items.find(a => a.id === id).authenticator
    assert.equal(await state(), 'pending')
    const { secret } = await provision()
    assert.equal(await state(), 'issued')
    const otp = current(new TOTP({ secret }))
    await call('/login', null, { ...body, otp: '12' }, 400)
    const wrong = String((Number(otp) + 1) % 1000000).padStart(6, '0')
    await call('/login', null, { ...body, otp: wrong }, 401)
    const session = await call('/login', null, { ...body, otp })
    await call('/login', null, { ...body, otp }, 401)
    assert.equal(await state(), 'confirmed')
    await call(path, session.token, { otp, verified: true }, 401)
    now += 30000
    const replacement = await provision()
    assert.notEqual(replacement.secret, secret)
    await call('/me', session.token, undefined, 401)
    const audit = db.prepare('SELECT * FROM audit').all()
    assert.equal(JSON.stringify(audit).includes(secret), false)
    assert.ok(audit.some(r => r.action.endsWith('authenticator.rotate') && r.resource_id === id && r.admin_id))
    assert.ok(audit.some(r => r.action === 'login.mfa.invalid' && r.actor_id === id))
    assert.equal(Buffer.from(db.prepare('SELECT ciphertext FROM workforce_mfa WHERE user_id=?').get(id).ciphertext).includes(replacement.secret), false)
    await call('/login', null, { ...body, otp: current(new TOTP({ secret: replacement.secret })) })
  }
  const backup = await createBackup(file, dir)
  const copy = await restoreBackup(backup.filename, dir)
  const restored = new DatabaseSync(copy.filename, { readOnly: true })
  try {
    assert.equal(restored.prepare('SELECT count(*) n FROM workforce_mfa').get().n, 0)
  } finally {
    restored.close()
  }
})

test('plano individual limita criação e transferência e preserva termos anteriores', async (t) => {
  const { db, credentials, call } = await fixture(t)
  const admin = (await call('/admin/login', null, credentials)).token
  const password = randomUUID()
  await require('../src/seed').seed(db, password)
  const login = async id => (await call('/login', null, { email: id + '@example.invalid', password })).token
  const pro = await login('pro-1')
  const tutor = await login('tutor-2')
  const path = '/admin/pro-licenses/pro-1'
  const plan = { kind: 'trial', label: 'Individual', childLimit: 1 }
  const decision = { status: 'active', version: 1, expiresAt: '2099-01-01T00:00:00.000Z',
    verification: 'registry', monthlyCents: 0, plan }
  const put = (change, status = 200) => call(path, admin, { ...decision, ...change }, status, 'PUT')
  await call(path, pro, decision, 401, 'PUT')
  await put({ monthlyCents: 1 }, 400)
  await put({})
  await put({ version: 2 }, 409)
  await call('/children', pro, { name: 'Teste' }, 409)
  const { code } = await call('/continuity', tutor, {
    childId: 'child-2', outgoing: 'pro-2', email: 'pro-1@example.invalid', consent: true,
  })
  await call('/invitations/accept', pro, { code }, 409)
  assert.equal(db.prepare("SELECT count(*) n FROM care_links WHERE user_id='pro-2'").get().n, 1)
  const promo = { ...plan, kind: 'coupon', childLimit: 2, coupon: 'DEMO', discountCents: 2000 }
  await put({ version: 2, plan: promo, monthlyCents: 1999 }, 400)
  const offer = { version: 2, plan: promo, monthlyCents: 9900 }
  assert.equal((await put(offer)).monthlyCents, 7900)
  await call('/invitations/accept', pro, { code })
  await put({ ...offer, version: 3 }, 409)
  await put({ version: 3, plan: { ...plan, kind: 'standard' } }, 409)
  const row = (await call('/admin/pro-licenses', admin)).items.find(item => item.proId === 'pro-1')
  assert.equal(row.linkedChildren, 2)
  assert.deepEqual(row.plan, promo)
  assert.equal(db.prepare('SELECT count(*) n FROM pro_plans').get().n, 2)
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='put_admin_pro-licenses_proId.coupon'").get().n, 1)
  await put({ version: 3, plan: null, monthlyCents: 9900 })
  await call('/children', pro, { name: 'Teste' })
})

test('Admin reconhece e revoga somente a sessão selecionada, sem expor tokens', {timeout:90000}, async t=>{
 const {db,call,credentials}=await fixture(t)
 const admin=(await call('/admin/login',null,credentials)).token
 const body={email:'session@example.invalid',password:randomUUID()}
 await require('../src/core/identity').createUser(db,{id:'tester',role:'tutor',name:'Teste',...body})
 const legacy=(await call('/login',null,body)).token
 const path='/admin/devices'
 await call(path,legacy,undefined,401)
 await call('/login',null,{...body,client:{app:'kids',release:'invalid'}},400)
 const current=(await call('/login',null,{...body,client:{app:'tutors',release:'2.1.0'}})).token
 const all=await call(path,admin)
 assert.equal(all.total,2)
 const row=all.items.find(r=>r.client==='tutors')
 assert.equal(row.release,'2.1.0')
 assert.ok(all.items.some(r=>r.client===null))
 assert.doesNotMatch(JSON.stringify(all),/session_hash|token|password|example.invalid/)
 const command={id:row.id,version:1,action:'recognize'}
 await call(path,admin,command)
 await call(path,admin,command,409)
 const trusted=(await call(path,admin)).items.find(r=>r.id===row.id)
 assert.ok(Date.parse(trusted.trustedUntil)<=Date.now()+3600000)
 assert.ok(Date.parse(trusted.trustedUntil)<=Date.parse(trusted.expires))
 db.prepare('UPDATE session_devices SET trusted_until=1 WHERE id=?').run(row.id)
 assert.equal((await call(path,admin)).items.find(r=>r.id===row.id).trustedUntil,null)
 await call(path,admin,{...command,version:2,action:'revoke'})
 await call('/me',current,undefined,401)
 await call('/me',legacy)
 assert.equal((await call(path,admin)).total,1)
 assert.ok(db.prepare("SELECT 1 FROM audit WHERE action LIKE '%.revoke' AND target_id='tester'").get())
})
