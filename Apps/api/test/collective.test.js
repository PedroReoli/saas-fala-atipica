const test = require('node:test')
const assert = require('node:assert/strict')
const { createHash, randomBytes, randomUUID } = require('node:crypto')
const { once } = require('node:events')
const express = require('express')
const { z } = require('zod')
const { openDatabase } = require('../src/core/db')
const { mount, handleError } = require('../src/core/http')
const collective = require('../src/institution/collective')

const month = '2024-02'
const start = month + '-01T00:00:00.000Z'
const end = '2024-03-01T00:00:00.000Z'
const hidden = { month, suppressed: true, population: null, participation: null }
const visible = { month, suppressed: false, population: '10–19', participation: '50% a menos de 75%' }

async function fixture(t, total, active) {
  const old = { NODE_ENV: process.env.NODE_ENV, FALA_SYNTHETIC_REPORTS: process.env.FALA_SYNTHETIC_REPORTS }
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  process.env.NODE_ENV = 'test'
  process.env.FALA_SYNTHETIC_REPORTS = '1'
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  const tokens = {}
  for (const role of ['manager', 'pro', 'tutor', 'kid']) {
    db.prepare('INSERT INTO users(id,name,email,role,password_hash) VALUES(?,?,?,?,?)')
      .run(role, role, role + '@example.invalid', role, 'invalid')
    tokens[role] = randomBytes(32).toString('base64url')
    db.prepare('INSERT INTO auth_sessions VALUES(?,?,?,?)')
      .run(createHash('sha256').update(tokens[role]).digest('hex'), role, Date.now(), Date.now() + 60000)
  }
  db.exec(`
    INSERT INTO orgs VALUES('a','Escola'),('b','Clínica');
    INSERT INTO org_members VALUES ('a','manager','owner',NULL),('a','pro','pro',NULL),('b','manager','manager',NULL);
    INSERT INTO org_groups VALUES ('a','x','Turma','class',NULL),('a','y','Grupo','group',NULL),('b','x','Grupo','group',NULL);
  `)
  function play(id, at = start) {
    db.prepare("INSERT INTO attempts VALUES(?,?,'kid',?,'palavras','geral',1,1,0,10,?)")
      .run(randomUUID(), String(id), randomUUID(), at)
  }
  function enroll(id) {
    db.prepare('INSERT INTO children VALUES(?,?)').run(String(id), 'Pessoa ' + id)
    db.prepare("INSERT INTO links VALUES('tutor',?,NULL)").run(String(id))
    db.prepare("INSERT INTO org_enrollments VALUES('a','x',?,'tutor',?,NULL)").run(String(id), start)
  }
  for (let i = 1; i <= total; i++) {
    enroll(i)
    if (i <= active) play(i)
  }
  const app = express()
  const { contract } = mount(app, db, () => {}, [collective])
  app.use(handleError)
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1/organizations/'
  const operation = contract.paths['/api/v1/organizations/{orgId}/collective'].get
  const media = operation.responses[200].content['application/json']
  const published = z.fromJSONSchema(JSON.parse(JSON.stringify(media.schema)))
  published.parse(media.example)
  async function get({ org = 'a', role = 'manager', query = 'month=' + month, status = 200 } = {}) {
    const response = await fetch(base + org + '/collective?' + query, {
      headers: { authorization: 'Bearer ' + tokens[role] },
    })
    const value = await response.json()
    assert.equal(response.status, status, JSON.stringify(value))
    if (status === 200) published.parse(value)
    else assert.equal(value.data, undefined)
    return value.data
  }
  const count = () => db.prepare('SELECT count(*) n FROM org_collective_snapshots').get().n
  return { db, get, count, play, enroll }
}

test('mês encerrado obrigatório, sem filtros, exportação ou consulta fora do vínculo', async t => {
  const { get, count } = await fixture(t, 10, 5)
  for (const query of ['', 'month=2024-13', 'month=0000-01', 'month=9999-12', 'month=' + new Date().toISOString().slice(0, 7),
    'month=2024-02&groupId=x', 'month=2024-02&month=2024-01', 'month=2024-02&export=csv', 'month=2024-02&from=2024-02-15']) {
    await get({ query, status: 400 })
  }
  await get({ role: 'unknown', status: 401 })
  await get({ role: 'tutor', status: 403 })
  await get({ role: 'kid', status: 403 })
  await get({ role: 'pro', org: 'b', status: 404 })
  assert.equal(count(), 0)
})

test('opt-in sintético protege cálculo, gravação e leitura de resultado prévio', async t => {
  const { get, count } = await fixture(t, 10, 5)
  delete process.env.FALA_SYNTHETIC_REPORTS
  assert.deepEqual(await get(), hidden)
  process.env.FALA_SYNTHETIC_REPORTS = '1'
  process.env.NODE_ENV = 'production'
  assert.deepEqual(await get(), hidden)
  assert.equal(count(), 0)
  process.env.NODE_ENV = 'development'
  assert.deepEqual(await get(), visible)
  assert.equal(count(), 1)
  process.env.FALA_SYNTHETIC_REPORTS = '0'
  assert.deepEqual(await get(), hidden)
})

test('congela por organização e mês, sem contornar revogação de membro', async t => {
  const { db, get, count, play } = await fixture(t, 10, 5)
  assert.deepEqual(await get({ role: 'pro' }), visible)
  play(6)
  assert.deepEqual(await get(), visible)
  assert.deepEqual(await get({ org: 'b' }), hidden)
  assert.deepEqual(await get({ query: 'month=2024-01' }), { ...hidden, month: '2024-01' })
  db.exec("UPDATE org_members SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='pro'")
  await get({ role: 'pro', status: 404 })
  assert.equal(count(), 3)
})

for (const [total, active] of [[9, 5], [10, 4], [10, 6]]) {
  test('supressão persistente para ' + active + ' participantes em ' + total, async t => {
    const { get, count, enroll, play } = await fixture(t, total, active)
    assert.deepEqual(await get(), hidden)
    enroll(11)
    if (active < 5) play(5)
    assert.deepEqual(await get(), hidden)
    assert.equal(count(), 1)
  })
}

test('troca de turma, lacuna, rodada repetida e limites de matrícula e mês UTC', async t => {
  const { db, get, play } = await fixture(t, 10, 4)
  play(1)
  play(5, '2024-02-29T23:59:59.999Z')
  play(6, end)
  const cut = '2024-02-10T00:00:00.000Z'
  db.prepare("UPDATE org_enrollments SET revoked_at=? WHERE child_id IN ('1','7','8')").run(cut)
  db.exec("INSERT INTO org_enrollments VALUES('a','y','7','tutor','2024-02-15T00:00:00.000Z',NULL)")
  play(7, cut)
  play(8, cut)
  db.prepare("UPDATE org_enrollments SET joined_at=? WHERE child_id='9'").run(cut)
  play(9)
  db.prepare("UPDATE links SET revoked_at=? WHERE child_id='10'").run(cut)
  play(10, cut)
  assert.deepEqual(await get(), visible)
})

test('vínculo de profissional não autoriza matrícula', async t => {
  const { db, get, play } = await fixture(t, 10, 4)
  db.exec(`INSERT INTO links VALUES('pro','5',NULL);
    UPDATE org_enrollments SET tutor_id='pro' WHERE child_id='5'`)
  play(5)
  assert.deepEqual(await get(), hidden)
})

test('arquivamento preserva o histórico e encerra a janela para novas rodadas', async t => {
  const { db, get, play } = await fixture(t, 10, 5)
  db.exec("UPDATE org_groups SET archived_at='2024-02-05T00:00:00.000Z' WHERE org_id='a'")
  play(6, '2024-02-06T00:00:00.000Z')
  assert.deepEqual(await get(), visible)
})

for (const [total, active, population, participation] of [
  [20, 5, '20–49', '25% a menos de 50%'],
  [50, 38, '50–99', '75% ou mais'],
  [100, 24, '100 ou mais', 'Menos de 25%'],
]) {
  test('faixas sem arredondamento para ' + active + ' de ' + total, async t => {
    const { get } = await fixture(t, total, active)
    assert.deepEqual(await get(), { ...visible, population, participation })
  })
}
