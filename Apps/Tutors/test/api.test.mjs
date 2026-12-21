import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { createService } from '../../api/server.js'
import { openDatabase } from '../../api/src/core/db.js'
import { transport } from '../../shared/web/http.ts'
import { createUser } from '../../api/src/core/identity.js'

const check = (api, status) => (error) => error instanceof api.ApiError && error.status === status

test('Tutors e servidor v1 em loopback com famílias sintéticas', { timeout: 60000 }, async (t) => {
  const db = openDatabase(':memory:')
  const { server, io } = createService(db)
  const previous = process.env.EXPO_PUBLIC_API_BASE_URL
  t.after(async () => {
    await io.close()
    db.close()
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL
    else process.env.EXPO_PUBLIC_API_BASE_URL = previous
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  process.env.EXPO_PUBLIC_API_BASE_URL = 'http://127.0.0.1:' + server.address().port + '/api'
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      return next(specifier === '../config/api' ? specifier + '.ts' : specifier, context)
    },
  })
  const api = await import('../src/family/api.ts')
  hooks.deregister()

  const password = randomUUID()
  for (const id of ['tutor-1', 'tutor-2', 'pro-1', 'kid-1']) {
    await createUser(db, { id, name: id, role: id.split('-')[0], email: id + '@example.invalid', password })
  }
  const first = await api.login(' tutor-1@example.invalid ', password)
  const second = await api.login('tutor-2@example.invalid', password)

  await t.test('recusa outro perfil, revoga o token rejeitado e não registra sessão vazia', async () => {
    await assert.rejects(api.login('pro-1@example.invalid', password), check(api, 403))
    assert.equal(db.prepare("SELECT count(*) AS n FROM auth_sessions WHERE user_id='pro-1'").get().n, 0)
    await assert.rejects(api.login('tutor-1@example.invalid', randomUUID()), check(api, 401))
    assert.deepEqual(await api.children(first), [])
    assert.deepEqual(await api.children(second), [])
  })

  const base = process.env.EXPO_PUBLIC_API_BASE_URL
  db.exec(
    "INSERT INTO pro_licenses(pro_id,status,expires_at,version) VALUES ('pro-1','active','2099-01-01T00:00:00.000Z',1)",
  )
  const auth = await transport(base).request('/login', 'POST', { email: 'pro-1@example.invalid', password })
  const pro = transport(base, auth.token)
  await assert.rejects(transport(base, first.token).request('/children', 'POST', { name: 'Exemplo' }), {
    status: 403,
  })
  const { id } = await pro.request('/children', 'POST', { name: 'Exemplo' })
  const invite = await pro.request('/children/' + id + '/invitations', 'POST', {
    email: first.user.email,
    role: 'tutor',
  })
  assert.equal((await api.accept(first, invite.code)).id, id)
  await t.test('somente um convite pessoal aceito habilita a segunda família', async () => {
    await assert.rejects(
      api.invite(first, id, 'ausente@example.invalid', 'pro'),
      (error) => check(api, 404)(error) && error.missingRecipient,
    )
    await assert.rejects(
      api.invite(second, id, first.user.email, 'tutor'),
      (error) => check(api, 404)(error) && !error.missingRecipient,
    )
    const code = await api.invite(first, id, second.user.email, 'tutor')
    await assert.rejects(api.load(second, id), check(api, 404))
    await assert.rejects(api.accept(first, code), check(api, 404))
    assert.equal((await api.accept(second, code)).id, id)
    await assert.rejects(api.accept(second, code), check(api, 404))
    const empty = await api.load(second, id)
    assert.equal(empty.average, null)
    assert.equal(empty.total, 0)
    assert.equal(empty.next, null)
    assert.deepEqual(empty.reports, [])
  })

  db.prepare("INSERT INTO links (user_id,child_id) VALUES ('kid-1',?)").run(id)
  const past = new Date(Date.now() - 100 * 86400000)
  const when = (days) => new Date(past.getTime() + days * 86400000).toISOString()
  const event = db.prepare(`INSERT INTO appointments
    (id, child_id, pro_id, starts_at, ends_at, duration_minutes, state) VALUES (?,?,'pro-1',?,?,30,?)`)
  const addEvent = (key, day, state) => event.run(key, id, when(day), when(day + 1 / 48), state)
  for (let i = 0; i < 51; i++) addEvent('old-' + i, i, 'finished')
  addEvent('cancelled', 101, 'cancelled')
  addEvent('next', 102, 'planned')
  addEvent('later', 103, 'planned')

  await t.test('busca todas as páginas da agenda, confirma e detecta versão antiga', async () => {
    const overview = await api.load(first, id)
    assert.equal(overview.appointments.length, 54)
    assert.equal(overview.next.id, 'next')
    assert.equal((await api.confirm(first, id, overview.next)).confirmed, true)
    assert.equal((await api.load(second, id)).next.confirmed, true)
    await assert.rejects(api.confirm(first, id, overview.next), check(api, 409))
    await assert.rejects(api.confirm(first, 'outro', overview.next), check(api, 409))
  })

  await t.test('100 tentativas recentes com média zero preservam o total completo', async () => {
    const put = db.prepare(`INSERT INTO attempts VALUES (?,?,'kid-1',?,'palavras','animais',1,0,1,10,?)`)
    for (let i = 0; i < 101; i++) put.run(randomUUID(), id, randomUUID(), when(i))
    const overview = await api.load(first, id)
    assert.equal(overview.total, 101)
    assert.equal(overview.attempts.length, 100)
    assert.equal(overview.average, 0)
    assert.equal(overview.attempts[0].playedAt, when(100))
    assert.ok(overview.achievements.includes('Primeira rodada'))
  })

  await t.test('aceita novas atividades sincronizadas junto ao histórico anterior', async () => {
    const names = ['trilha-das-silabas', 'casa-das-rimas', 'cesto-das-coisas', 'antes-e-depois', 'mapa-dos-bichos']
    const put = db.prepare(`INSERT INTO attempts VALUES (?,?,'kid-1',?,?,'brincadeira',1,1,0,5,?)`)
    names.forEach((name, i) => put.run(randomUUID(), id, randomUUID(), name, when(99 - i)))
    const overview = await api.load(first, id)
    assert.equal(overview.total, 106)
    for (const name of names) assert.ok(overview.attempts.some(item => item.game === name))
  })

  await t.test('somente o destinatário vê o relatório e o envio é idempotente', async () => {
    db.prepare("INSERT INTO clinical_reports VALUES ('r','old-0','tutor-1',1,?)").run(when(1))
    db.prepare("INSERT INTO report_revisions VALUES ('r',1,'Resumo','Orientação',NULL,'pro-1',?)").run(
      when(1),
    )
    const request = randomUUID()
    const sent = await api.send(first, id, 'pro-1', ' Uma dúvida ', request)
    assert.deepEqual(await api.send(first, id, 'pro-1', 'Uma dúvida', request), sent)
    await assert.rejects(api.send(first, id, 'pro-1', 'Outro texto', request), check(api, 409))
    const a = await api.load(first, id)
    const b = await api.load(second, id)
    assert.equal(a.reports[0].guidance, 'Orientação')
    assert.deepEqual(a.messages, [sent])
    assert.deepEqual(b.messages, [])
    assert.deepEqual(b.reports, [])
    assert.equal(a.contacts[0].id, 'pro-1')
    await api.revoke(second, id, second.user.id)
    await assert.rejects(api.load(second, id), check(api, 404))
    await api.revoke(first, id, 'pro-1')
    assert.deepEqual(await api.children(first), [])
    await assert.rejects(api.load(first, id), check(api, 404))
  })

  await t.test('continuidade sem profissional só recupera o perfil após aceite do PRO', async () => {
    assert.deepEqual(await api.continuity(second), [])
    const [profile] = await api.continuity(first)
    assert.equal(profile.id, id)
    assert.deepEqual(profile.team, [])
    const cancelled = await api.authorizeTransfer(first, id, null, auth.user.email)
    assert.equal((await api.continuity(first))[0].pending.requestId, cancelled.requestId)
    await api.cancelTransfer(first, id, cancelled.requestId)
    await assert.rejects(pro.request('/invitations/accept', 'POST', { code: cancelled.code }), { status: 404 })
    const { code } = await api.authorizeTransfer(first, id, null, auth.user.email)
    assert.deepEqual(await api.children(first), [])
    await pro.request('/invitations/accept', 'POST', { code })
    assert.equal((await api.children(first))[0].id, id)
    assert.equal((await api.continuity(first))[0].pending, null)
    assert.deepEqual((await api.load(first, id)).messages, [])
    assert.deepEqual((await api.load(first, id)).reports, [])
  })

  await t.test('revogação, fim de sessão e indisponibilidade não viram dados de exemplo', async () => {
    await assert.rejects(api.load(first, '../'), check(api, 400))
    await api.logout(first)
    await assert.rejects(api.children(first), check(api, 401))
    await assert.rejects(api.children({ ...second, expiresAt: when(0) }), check(api, 401))
    await new Promise((resolve) => server.close(resolve))
    await assert.rejects(api.children(second), check(api, 0))
  })
})
