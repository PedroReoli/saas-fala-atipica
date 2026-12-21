import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import { openDatabase } from '../../api/src/core/db.js'
import { createService } from '../../api/server.js'
import { createUser, login } from '../../api/src/core/identity.js'
import { transport } from '../../shared/web/http.ts'
import { createGroup, groups, invite, members, remove } from '../src/management/ManagementModel.ts'

test('gestão em duas organizações, aceite pessoal, saída e encerramento de turma', async (t) => {
  const db = openDatabase(':memory:')
  const { server, io } = createService(db)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await io.close()
    db.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port + '/api'
  async function account(id, role) {
    const password = randomUUID()
    const email = id + '@example.invalid'
    await createUser(db, { id, name: id, email, role, password })
    const { user, token } = await login(db, email, password)
    return { user, ...transport(base, token) }
  }
  const owner = await account('titular', 'manager')
  const manager = await account('gestor', 'manager')
  const pro = await account('profissional', 'pro')
  db.exec("INSERT INTO pro_licenses(pro_id,status,expires_at,version) VALUES ('profissional','active','2099-01-01T00:00:00.000Z',1)")
  const tutor = await account('familia', 'tutor')
  const school = await owner.request('/organizations', 'POST', { name: 'Escola' })
  const clinic = await manager.request('/organizations', 'POST', { name: 'Clínica' })
  const asManager = { ...school, role: 'manager' }
  const asPro = { ...school, role: 'pro' }
  const accept = '/organization-invitations/accept'
  await assert.rejects(groups(owner, clinic), { status: 404 })
  const { code } = await invite(owner, school, { role: 'manager', email: manager.user.email })
  await assert.rejects(pro.request(accept, 'POST', { code }), { status: 404 })
  await manager.request(accept, 'POST', { code })
  await assert.rejects(manager.request(accept, 'POST', { code }), { status: 404 })
  const proInvite = await invite(owner, school, { role: 'pro', email: pro.user.email })
  await pro.request(accept, 'POST', { code: proInvite.code })
  const team = await members(pro, asPro)
  assert.equal(team.length, 3)
  const group = await createGroup(manager, asManager, { name: ' Turma A ', kind: 'class' })
  await assert.rejects(createGroup(owner, school, { name: 'Turma A', kind: 'group' }), { status: 409 })
  assert.deepEqual(await groups(pro, asPro), [group])
  assert.deepEqual(await groups(manager, clinic), [])
  await assert.rejects(remove(manager, clinic, { target: 'group', group }), { status: 404 })
  const child = await pro.request('/children', 'POST', { name: 'Exemplo sintético' })
  const link = await pro.request('/children/' + child.id + '/invitations', 'POST', {
    role: 'tutor',
    email: tutor.user.email,
  })
  await tutor.request('/invitations/accept', 'POST', { code: link.code })
  const familyInvite = await invite(manager, asManager, {
    role: 'tutor',
    groupId: group.id,
    email: tutor.user.email,
  })
  await tutor.request(accept, 'POST', { code: familyInvite.code, childId: child.id })
  assert.deepEqual(await groups(owner, school), [group])
  assert.equal((await tutor.list('/children')).length, 1)
  const enrollment = '/children/' + child.id + '/enrollments'
  assert.equal((await tutor.request(enrollment)).items.length, 1)
  await remove(owner, school, { target: 'group', group })
  assert.deepEqual(await groups(manager, asManager), [])
  assert.deepEqual((await tutor.request(enrollment)).items, [])
  await remove(pro, asPro, { target: 'member', member: team.find((person) => person.role === 'pro') })
  await assert.rejects(members(pro, asPro), { status: 404 })
  await remove(owner, school, { target: 'member', member: team.find((person) => person.role === 'manager') })
  await assert.rejects(groups(manager, asManager), { status: 404 })
  assert.equal((await members(manager, clinic)).length, 1)
})

test('ações incompatíveis com a função são barradas antes de enviar', async () => {
  let requests = 0
  const client = {
    user: { id: 'a' },
    request: () => {
      requests++
    },
  }
  const org = { id: 'escola', role: 'pro' }
  const group = { id: 'g', kind: 'class', name: 'Turma' }
  await assert.rejects(createGroup(client, org, group), /indisponível/)
  await assert.rejects(remove(client, org, { target: 'group', group }), /indisponível/)
  await assert.rejects(
    invite(client, { ...org, role: 'manager' }, { role: 'pro', email: 'pro@example.invalid' }),
    /indisponível/,
  )
  await assert.rejects(
    remove(client, org, { target: 'member', member: { id: 'b', role: 'manager' } }),
    /indisponível/,
  )
  await assert.rejects(
    remove(client, { ...org, role: 'owner' }, { target: 'member', member: { id: 'a', role: 'owner' } }),
    /indisponível/,
  )
  assert.equal(requests, 0)
})

test('paginação, recusa de campos individuais e recibos inválidos', async () => {
  const org = { id: 'escola', role: 'owner' }
  const group = { id: 'g', kind: 'group', name: 'Grupo' }
  const items = Array.from({ length: 100 }, (_, n) => ({ ...group, id: 'grupo-' + n }))
  const client = { request: async (path) => ({ items: path.endsWith('offset=0') ? items : [group] }) }
  assert.equal((await groups(client, org)).length, 101)
  await assert.rejects(groups({ request: async () => ({ items }) }, org), /Lista alterada/)
  await assert.rejects(groups({ request: async () => ({ items: [{ ...group, childId: 'pessoal' }] }) }, org))
  await assert.rejects(remove({ request: async () => ({ revoked: false }) }, org, { target: 'group', group }))
})
