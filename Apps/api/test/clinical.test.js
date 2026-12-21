const test = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { z } = require('zod')
const { openDatabase, transaction } = require('../src/core/db')
const clinical = require('../src/care/clinical')

const routes = new Map()
clinical(route => routes.set(route.method + ' ' + route.path, route))
const child = '/children/:childId'
const appointments = child + '/appointments'
const session = appointments + '/:appointmentId'
const notes = session + '/notes'
const reports = child + '/reports'
const detail = reports + '/:reportId'
const messages = child + '/messages'
const time = { startsAt: '2027-02-15T09:00:00-03:00', durationMinutes: 45 }

function setup(t) {
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  db.exec("INSERT INTO children VALUES('a','A'), ('b','B')")
  for (const id of ['pro-1', 'pro-2', 'tutor-1', 'tutor-2', 'tutor-3']) {
    db.prepare('INSERT INTO users(id,name,email,role,password_hash) VALUES(?,?,?,?,?)')
      .run(id, id, id + '@example.invalid', id.split('-')[0], 'invalid')
    if (id !== 'tutor-3') db.prepare("INSERT INTO links(user_id,child_id) VALUES(?,'a')").run(id)
  }
  db.exec("INSERT INTO links(user_id,child_id) VALUES('pro-1','b'), ('tutor-3','b')")
  db.exec("INSERT INTO pro_licenses SELECT id,'active','2099-01-01T00:00:00.000Z',1 FROM users WHERE role='pro'")
  const params = { childId: 'a' }
  const fail = (status, code) => { throw Object.assign(new Error(code), { status }) }
  function call(method, path, data = {}, actor = 'pro-1') {
    const user = db.prepare('SELECT id,role FROM users WHERE id=?').get(actor)
    const route = routes.get(method + ' ' + path)
    assert.ok(route.roles.includes(user.role))
    const body = route.body?.parse(data)
    const query = route.query?.parse(data)
    return transaction(db, () => route.output.parse(route.handle({
      db, user, fail, body, query, params: path.startsWith(child) ? params : {},
    })))
  }
  function create() {
    const row = call('post', appointments, time)
    params.appointmentId = row.id
    return row
  }
  function finish() {
    create()
    call('patch', session, { action: 'start', version: 1 })
    call('patch', session, { action: 'finish', version: 2 })
  }
  function revoke(id) {
    db.prepare("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE child_id='a' AND user_id=?").run(id)
  }
  return { db, call, create, finish, params, revoke }
}

test('exemplos tipados, escopos e paginação limitada', () => {
  for (const route of routes.values()) {
    route.output.parse(route.sample)
    route.body?.parse(route.example)
    if (route.query) assert.equal(route.query.safeParse({ limit: 51 }).success, false)
    for (const schema of [route.body, route.query, route.output].filter(Boolean)) {
      z.toJSONSchema(schema, { target: 'openapi-3.0', io: 'input' })
    }
    if (route.path === notes || route.path.endsWith('/revisions')) assert.deepEqual(route.roles, ['pro'])
    assert.ok(!route.roles.includes('kid') && !route.roles.includes('manager'))
  }
})

test('conflitos da criança e do profissional, intervalo adjacente e isolamento por atendimento', t => {
  const { create, call, params } = setup(t)
  assert.equal(create().startsAt, '2027-02-15T12:00:00.000Z')
  assert.throws(() => call('post', appointments, time, 'pro-2'), /SCHEDULE_CONFLICT/)
  assert.throws(() => call('get', session, {}, 'pro-2'), { status: 404 })
  params.childId = 'b'
  assert.throws(() => call('get', session), { status: 404 })
  assert.throws(() => call('post', appointments, time), /SCHEDULE_CONFLICT/)
  call('post', appointments, { ...time, startsAt: '2027-02-15T12:45:00Z' })
  assert.equal(call('get', '/appointments', { offset: 1, limit: 1 }).items[0].childId, 'b')
  assert.equal(call('get', '/appointments', {}, 'tutor-1').items.length, 1)
  assert.equal(call('get', appointments, { from: '2027-02-15T13:00:00Z' }).items.length, 0)
})

test('responsável confirma, reagendamento exige nova confirmação, cancelamento libera horário', t => {
  const { create, call } = setup(t)
  create()
  const confirm = { action: 'confirm', version: 1 }
  assert.throws(() => call('patch', session, confirm), { status: 403 })
  assert.throws(() => call('patch', session, { action: 'cancel', version: 1 }, 'tutor-1'), { status: 403 })
  assert.equal(call('patch', session, confirm, 'tutor-1').confirmed, true)
  assert.throws(() => call('patch', session, confirm, 'tutor-2'), { status: 409 })
  const next = { startsAt: '2027-02-15T16:00:00Z', durationMinutes: 60 }
  assert.equal(call('patch', session, { ...next, action: 'reschedule', version: 2 }).confirmed, false)
  assert.equal(call('patch', session, { action: 'cancel', version: 3 }).state, 'cancelled')
  assert.throws(() => call('patch', session, { action: 'start', version: 4 }), { status: 409 })
  assert.equal(call('post', appointments, next).state, 'planned')
})

test('nota privada persiste, preserva versões com motivo e recusa escrita concorrente', t => {
  const { call, create } = setup(t)
  create()
  const first = { text: '<teste> registro sintético', version: 0 }
  assert.throws(() => call('post', notes, first), { status: 409 })
  call('patch', session, { action: 'start', version: 1 })
  const original = call('post', notes, first)
  assert.deepEqual(call('get', notes).items, [original])
  assert.throws(() => call('post', notes, { ...first, version: 1 }), z.ZodError)
  const edit = { version: 1, reason: 'Revisão', text: 'Corrigido' }
  const changed = call('post', notes, edit)
  assert.throws(() => call('post', notes, edit), { status: 409 })
  assert.deepEqual(call('get', notes).items, [changed, original])
  assert.throws(() => call('get', notes, {}, 'pro-2'), { status: 404 })
  assert.equal(JSON.stringify(call('get', session, {}, 'tutor-1')).includes('Corrigido'), false)
})

test('relatório individual, compartilhamento dirigido, revogação e correção privada', t => {
  const { call, finish, params, revoke, db } = setup(t)
  finish()
  const body = { appointmentId: params.appointmentId, summary: 'Resumo', guidance: 'Orientação' }
  assert.throws(() => call('post', reports, { ...body, tutorId: 'tutor-3' }), { status: 404 })
  const report = call('post', reports, body)
  params.reportId = report.id
  assert.throws(() => call('post', reports, body), { status: 409 })
  assert.deepEqual(call('get', '/reports').items, [report])
  const share = { action: 'share', version: 1, tutorId: 'tutor-1' }
  assert.throws(() => call('get', detail, {}, 'tutor-1'), { status: 404 })
  const shared = call('patch', detail, share)
  assert.deepEqual(call('get', reports, {}, 'tutor-1').items, [shared])
  assert.deepEqual(call('get', detail, {}, 'tutor-1'), shared)
  for (const actor of ['tutor-2', 'pro-2']) {
    assert.throws(() => call('get', detail, {}, actor), { status: 404 })
    assert.deepEqual(call('get', '/reports', {}, actor).items, [])
  }
  assert.throws(() => call('patch', detail, { version: 1, action: 'revoke' }), { status: 409 })
  call('patch', detail, { version: 2, action: 'revoke' })
  assert.deepEqual(call('get', '/reports', {}, 'tutor-1').items, [])
  call('patch', detail, { ...share, version: 3 })
  call('patch', detail, { action: 'correct', version: 4, reason: 'Ajuste', summary: 'Novo' })
  assert.deepEqual(call('get', detail + '/revisions').items.map(x => x.summary), ['Novo', 'Resumo'])
  assert.throws(() => call('get', detail, {}, 'tutor-1'), { status: 404 })
  call('patch', detail, { ...share, version: 5 })
  revoke('tutor-1')
  db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='tutor-1'")
  assert.deepEqual(call('get', '/reports', {}, 'tutor-1').items, [])
  assert.equal(call('get', detail).version, 7)
})

test('falha da segunda gravação reverte o relatório inteiro', t => {
  const { db, call, finish, params } = setup(t)
  finish()
  db.exec("CREATE TRIGGER simulate_failure BEFORE INSERT ON report_revisions BEGIN SELECT RAISE(ABORT,'simulado'); END")
  assert.throws(() => call('post', reports, { appointmentId: params.appointmentId, summary: 'Teste' }), /simulado/)
  assert.equal(db.prepare('SELECT count(*) n FROM clinical_reports').get().n, 0)
})

test('mensagens idempotentes acessíveis aos participantes até revogação', t => {
  const { call, revoke } = setup(t)
  const input = { recipientId: 'pro-1', requestId: randomUUID(), text: 'Observação' }
  const sent = call('post', messages, input, 'tutor-1')
  assert.deepEqual(call('post', messages, input, 'tutor-1'), sent)
  assert.throws(() => call('post', messages, { ...input, text: 'Outra' }, 'tutor-1'), { status: 409 })
  assert.deepEqual(call('get', messages).items, [sent])
  assert.deepEqual(call('get', messages, {}, 'tutor-2').items, [])
  assert.deepEqual(call('get', child + '/contacts').items.map(x => x.id), ['tutor-1', 'tutor-2'])
  assert.throws(() => call('post', messages, { ...input, recipientId: 'tutor-3' }), { status: 404 })
  revoke('pro-1')
  assert.deepEqual(call('get', messages, {}, 'tutor-1').items, [])
  assert.throws(() => call('post', messages, input, 'tutor-1'), { status: 404 })
})

test('HTTP local autoriza apenas o profissional e confirma uma edição concorrente', async t => {
  const { createService } = require('../server')
  const { resetPassword, login } = require('../src/core/identity')
  const { db, call, create, revoke } = setup(t)
  const row = create()
  call('patch', session, { action: 'start', version: 1 })
  const { io, server } = createService(db)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    async function token(id) {
      const password = randomUUID()
      await resetPassword(db, id, password)
      return (await login(db, id + '@example.invalid', password)).token
    }
    const pro = await token('pro-1')
    const tutor = await token('tutor-1')
    const url = 'http://127.0.0.1:' + server.address().port + '/api/v1/children/a/appointments/' + row.id + '/notes'
    const request = (auth, body) => fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + auth, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal((await request(tutor)).status, 403)
    assert.equal((await request(pro, { version: 0, text: ' ' })).status, 400)
    const writes = await Promise.all(['Texto A', 'Texto B'].map(text => request(pro, { version: 0, text })))
    assert.deepEqual(writes.map(response => response.status).sort(), [200, 409])
    const saved = (await writes.find(response => response.ok).json()).data
    assert.deepEqual((await (await request(pro)).json()).data.items, [saved])
    assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action LIKE 'post%notes'").get().n, 1)
    revoke('pro-1')
    assert.equal((await request(pro)).status, 404)
  } finally {
    await new Promise(resolve => io.close(resolve))
  }
})

test('saída do profissional libera a agenda da criança e a dele sem reativar o horário no retorno', t => {
  const { db, call, create, params, revoke } = setup(t)
  const original = create()
  revoke('tutor-1')
  assert.equal(call('get', session).state, 'planned')
  revoke('pro-1')
  assert.equal(call('post', appointments, time, 'pro-2').state, 'planned')
  params.childId = 'b'
  assert.equal(call('post', appointments, time).state, 'planned')
  db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='pro-1' AND child_id='a'")
  params.childId = 'a'
  assert.deepEqual(call('get', session), { ...original, state: 'cancelled', version: 2 })
})

test('saída do profissional mantém histórico concluído', t => {
  const { db, call, finish, revoke } = setup(t)
  finish()
  const original = call('get', session)
  revoke('pro-1')
  db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='pro-1' AND child_id='a'")
  assert.deepEqual(call('get', session), original)
})
