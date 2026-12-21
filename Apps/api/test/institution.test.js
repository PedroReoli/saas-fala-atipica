const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const test = require('node:test')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { createUser, login } = require('../src/core/identity')

test('organizações em base sintética isolada', { timeout: 60000 }, async (t) => {
  const db = openDatabase(':memory:')
  const { io, server } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  const sessions = {}
  const email = (id) => id + '@example.invalid'
  for (const id of ['manager-1', 'manager-2', 'pro-1', 'tutor-1', 'tutor-2']) {
    const password = randomUUID()
    await createUser(db, { id, name: 'Perfil ' + id, role: id.split('-')[0], email: email(id), password })
    sessions[id] = (await login(db, email(id), password)).token
  }
  db.exec(`
    INSERT INTO children VALUES ('child-1','Criança de teste'), ('child-2','Outro perfil');
    INSERT INTO users VALUES ('pro-2','pro-2@example.invalid','Teste','pro','invalid');
    INSERT INTO links VALUES ('pro-2','child-1',NULL),('pro-2','child-2',NULL);
    INSERT INTO pro_licenses VALUES ('pro-2','active','2099-01-01T00:00:00.000Z',1);
    INSERT INTO links VALUES ('tutor-1','child-1',NULL), ('tutor-2','child-2',NULL), ('tutor-2','child-1',NULL);
  `)
  function client(id) {
    return async function call(path, body, status = 200) {
      const remove = body === 'DELETE'
      const response = await fetch(origin + path, {
        headers: { Authorization: 'Bearer ' + sessions[id], 'Content-Type': 'application/json' },
        method: remove ? 'DELETE' : body ? 'POST' : 'GET',
        body: remove ? undefined : JSON.stringify(body),
      })
      const result = await response.json()
      if (Array.isArray(status)) {
        assert.ok(status.includes(response.status))
        return response.status
      }
      assert.equal(response.status, status, id + ' ' + path + ' ' + (result.error?.code ?? ''))
      if (status !== 200) assert.equal(result.data, undefined)
      return result.data
    }
  }
  const owner = client('manager-1')
  const other = client('manager-2')
  const pro = client('pro-1')
  const tutor = client('tutor-1')
  const neighbor = client('tutor-2')
  const org = await owner('/organizations', { name: 'Escola de teste' })
  const clinic = await other('/organizations', { name: 'Clínica de teste' })
  const school = '/organizations/' + org.id
  const foreign = '/organizations/' + clinic.id
  const a = await owner(school + '/groups', { name: 'A', kind: 'class' })
  const b = await other(foreign + '/groups', { name: 'A', kind: 'group' })
  const preview = '/organization-invitations/preview'
  const accept = '/organization-invitations/accept'
  const enrollment = '/children/child-1/enrollments'
  const leave = school + '/enrollments/child-1'
  async function invite(id, groupId, issue = owner) {
    const result = await issue(school + '/invitations', { email: email(id), role: id.split('-')[0], groupId })
    assert.ok(Math.abs(Date.parse(result.expiresAt) - Date.now() - 86400000) < 60000)
    assert.ok(!JSON.stringify(db.prepare('SELECT * FROM org_invitations').all()).includes(result.code))
    return { code: result.code }
  }

  await t.test('unidades isoladas, vagas concorrentes, edição e distribuição sem privilégios', async () => {
    const url = school + '/units'
    const roster = url + '/directory'
    const unit = await owner(url, { name: 'Centro', capacity: 1 })
    const remote = await other(foreign + '/units', { name: 'Centro', capacity: 1 })
    await other(url, undefined, 404)
    await tutor(roster, undefined, 403)
    await owner(url, { name: 'CENTRO', capacity: 5 }, 409)
    await owner(url, { name: 'Centro', capacity: 0 }, 400)
    const allocation = { kind: 'group', id: a.id, previous: null, unitId: unit.id }
    await owner(roster, { ...allocation, unitId: remote.id }, 404)
    await owner(roster, { ...allocation, id: b.id }, 404)
    await owner(roster, allocation)
    await owner(roster, allocation, 409)
    assert.equal((await owner(roster + '?limit=1')).items[0].unitId, unit.id)
    db.prepare("INSERT INTO org_members(org_id,user_id,role) VALUES(?,'pro-1','pro'),(?,'pro-2','pro')").run(org.id, org.id)
    await pro(url, undefined, 403)
    const assign = id => ({ ...allocation, kind: 'pro', id })
    const race = await Promise.all(['pro-1', 'pro-2'].map(id => owner(roster, assign(id), [200,409])))
    assert.deepEqual(race.sort(), [200,409])
    const edited = {name:'Centro', capacity:2, edit:{id:unit.id, revision:unit.revision}}
    const result = await owner(url, edited)
    assert.equal(result.staff, 1)
    assert.equal(result.groups, 1)
    await owner(url, edited, 409)
    for (const item of (await owner(roster)).items.filter(row=>row.kind==='pro'&&!row.unitId))
      await owner(roster, assign(item.id))
    await owner(url,{...edited,capacity:1,edit:{id:unit.id,revision:result.revision}},409)
    db.prepare("UPDATE org_members SET revoked_at='2025-01-01' WHERE role='pro' AND org_id=?").run(org.id)
    assert.equal((await owner(url)).items[0].staff,0)
    await owner(roster,{...allocation,previous:unit.id,unitId:null})
    assert.equal((await owner(url)).items[0].groups,0)
    assert.ok(db.prepare("SELECT 1 FROM audit WHERE action LIKE '%.group.release' AND resource_id=? AND target_id=?").get(unit.id,a.id))
  })

  await t.test(
    'escopo do grupo, nomes, parâmetros, chaves compostas e ausência de acesso clínico',
    async () => {
      assert.deepEqual((await owner('/organizations')).items, [org])
      assert.deepEqual((await owner(school + '/groups')).items, [a])
      assert.deepEqual((await owner(school + '/groups?limit=1&offset=1')).items, [])
      await owner(school + '/groups?childId=child-1', undefined, 400)
      await owner(school + '/groups', { name: '  a  ', kind: 'class' }, 409)
      await owner(school + '/groups', { name: '   ', kind: 'group' }, 400)
      await other(school + '/members', undefined, 404)
      await other(school + '/groups', { name: 'B', kind: 'group' }, 404)
      await owner(school + '/groups/' + b.id, 'DELETE', 404)
      await owner(school + '/invitations', { email: email('tutor-1'), role: 'tutor', groupId: b.id }, 404)
      await owner(school + '/invitations', { email: email('tutor-1'), role: 'tutor' }, 400)
      await owner('/children/child-1/attempts', undefined, 403)
      await owner('/children/child-1/appointments/a1/notes', undefined, 403)
      await owner(school + '/members/manager-1', 'DELETE', 403)
      await tutor(school + '/members', undefined, 403)
      assert.throws(
        () =>
          db
            .prepare(`INSERT INTO org_enrollments VALUES (?,?,'child-1','tutor-1',?,NULL)`)
            .run(org.id, b.id, new Date().toISOString()),
        /FOREIGN KEY/,
      )
    },
  )

  await t.test('aceite pessoal por função, separação de organizações e saída da equipe', async () => {
    const join = await invite('manager-2')
    await pro(preview, join, 404)
    assert.deepEqual(await other(preview, join), { name: org.name, role: 'manager', groupName: null })
    await other(accept, { ...join, childId: 'child-1' }, 400)
    await other(accept, join)
    await other(accept, join, 404)
    assert.equal((await other('/organizations')).items.length, 2)
    await other(school + '/invitations', { email: email('pro-1'), role: 'pro' }, 403)
    const invitation = await invite('pro-1')
    await pro(accept, invitation)
    assert.equal((await pro(school + '/members')).items.length, 3)
    await pro(school + '/groups', { name: 'B', kind: 'class' }, 403)
    await pro(school + '/members/manager-2', 'DELETE', 403)
    await pro('/children/child-1/attempts', undefined, 404)
    await pro(school + '/members/pro-1', 'DELETE')
    await pro(school + '/groups', undefined, 404)
    const expired = await invite('pro-1')
    db.exec("UPDATE org_invitations SET expires_at='2020-01-01T00:00:00.000Z' WHERE accepted_at IS NULL")
    await pro(accept, expired, 404)
    const pending = await invite('tutor-1', a.id, other)
    await owner(school + '/members/manager-2', 'DELETE')
    const removals = db
      .prepare(
        "SELECT target_id FROM audit WHERE action LIKE 'delete%members%' AND resource_id=? ORDER BY id",
      )
      .all(org.id)
    assert.deepEqual(
      removals.map((row) => row.target_id),
      ['pro-1', 'manager-2'],
    )
    await other(school + '/members', undefined, 404)
    assert.deepEqual((await other('/organizations')).items, [clinic])
    await tutor(accept, { ...pending, childId: 'child-1' }, 404)
  })

  await t.test('matrícula exige o autorizador, não duplica e mantém o histórico', async () => {
    const personal = await invite('tutor-1', a.id)
    assert.deepEqual(await tutor(preview, personal), { name: org.name, groupName: 'A', role: 'tutor' })
    const body = { ...personal, childId: 'child-1' }
    await neighbor(accept, body, 404)
    await tutor(accept, personal, 400)
    await tutor(accept, { ...personal, childId: 'child-2' }, 404)
    db.exec(
      "CREATE TRIGGER test_abort BEFORE INSERT ON org_enrollments BEGIN SELECT RAISE(ABORT,'test'); END",
    )
    await tutor(accept, body, 500)
    db.exec('DROP TRIGGER test_abort')
    await tutor(preview, personal)
    const twice = () => tutor(accept, body, [200, 404])
    assert.deepEqual((await Promise.all([twice(), twice()])).sort(), [200, 404])
    const audit = db
      .prepare(
        `SELECT resource_id,target_id FROM audit
      WHERE actor_id='tutor-1' AND action='post_organization-invitations_accept'`,
      )
      .all()
    assert.deepEqual(
      audit.map((row) => [row.resource_id, row.target_id]),
      [[org.id, 'child-1']],
    )
    assert.deepEqual(await tutor(enrollment), { items: [{ id: org.id, name: org.name, groupName: 'A' }] })
    assert.deepEqual(await neighbor(enrollment), { items: [] })
    const duplicate = { ...(await invite('tutor-2', a.id)), childId: 'child-1' }
    await neighbor(accept, duplicate, 409)
    await neighbor(leave, 'DELETE', 404)
    await tutor(leave, 'DELETE')
    assert.deepEqual(await tutor(enrollment), { items: [] })
    await neighbor(accept, duplicate)
    await tutor(leave, 'DELETE', 404)
    db.exec(
      "UPDATE links SET revoked_at='2028-01-01T10:00:00.923Z' WHERE user_id='tutor-2' AND child_id='child-1'",
    )
    assert.equal(
      db.prepare("SELECT revoked_at FROM org_enrollments WHERE tutor_id='tutor-2'").get().revoked_at,
      '2028-01-01T10:00:00.923Z',
    )
    db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='tutor-2' AND child_id='child-1'")
    assert.deepEqual(await neighbor(enrollment), { items: [] })
    assert.equal(
      db.prepare('SELECT COUNT(*) AS n FROM org_enrollments WHERE revoked_at IS NOT NULL').get().n,
      2,
    )
  })

  await t.test('arquivamento revoga matrícula e código pendente sem afetar a outra organização', async () => {
    const pending = await invite('tutor-2', a.id)
    await tutor(accept, { ...(await invite('tutor-1', a.id)), childId: 'child-1' })
    await owner(school + '/groups/' + a.id, 'DELETE')
    await neighbor(preview, pending, 404)
    await neighbor(accept, { ...pending, childId: 'child-2' }, 404)
    assert.deepEqual(await owner(school + '/groups'), { items: [] })
    assert.deepEqual(await tutor(enrollment), { items: [] })
    assert.deepEqual(await other(foreign + '/groups'), { items: [b] })
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
  })
  await t.test('importação atômica e resumo restrito à gestão local', async () => {
    const path = school + '/groups/import'
    const batch = { items: [{ name: 'B', kind:'class' }, { name:'C',kind:'group' }] }
    await other(path, batch, 404)
    await other(school + '/overview', undefined, 404)
    await tutor(school + '/overview', undefined, 403)
    await pro(path, batch, 403)
    await owner(path, {items:Array(26).fill(batch.items[0])}, 400)
    await owner(path, {items:[batch.items[0], {name:'b',kind:'class'}]},409)
    assert.deepEqual(await owner(school+'/groups'), {items:[]})
    assert.deepEqual(await owner(path,batch),{created:2})
    await owner(path,batch,409)
    const stats = await owner(school+'/overview')
    assert.equal(stats.classes,1)
    assert.equal(stats.groups,1)
    assert.equal((await other(foreign+'/overview')).classes,0)
    assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='post_organizations_orgId_groups_import' AND resource_id=?").get(org.id).n,1)
  })
})
