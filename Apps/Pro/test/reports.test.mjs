import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { createService } from '../../api/server.js'
import { openDatabase } from '../../api/src/core/db.js'
import { createUser, login } from '../../api/src/core/identity.js'
import { transport } from '../../shared/web/http.ts'
import { readReports, saveReport } from '../src/clinical/ReportsData.ts'

const draft = { summary: 'Resumo sintético', guidance: 'Revisar em família', reason: '' }

test('Pro cria relatório privado, libera para apenas uma conta e revoga após correção', async (t) => {
  const db = openDatabase(':memory:')
  const { io, server } = createService(db)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await io.close()
    db.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port + '/api'
  db.exec("INSERT INTO children VALUES ('child-1','Exemplo')")
  async function account(id) {
    const password = randomUUID()
    const email = id + '@example.invalid'
    await createUser(db, { id, role: id.split('-')[0], name: id, email, password })
    db.prepare("INSERT INTO links(user_id, child_id) VALUES(?,'child-1')").run(id)
    const { token, user } = await login(db, email, password)
    return { user, ...transport(base, token) }
  }
  const client = await account('pro-1')
  db.exec("INSERT INTO pro_licenses(pro_id,status,expires_at,version) VALUES ('pro-1','active','2099-01-01T00:00:00.000Z',1)")
  const tutor = await account('tutor-1')
  const other = await account('tutor-2')
  const path = '/children/child-1/appointments'
  const { id } = await client.request(path, 'POST', { startsAt: '2026-12-20T10:00:00Z', durationMinutes: 30 })
  const ctx = { client, appointmentId: id, childId: 'child-1' }
  const create = { action: 'create', draft }
  assert.deepEqual(await readReports(ctx), { current: null, others: [] })
  await assert.rejects(saveReport(ctx, create), { status: 409 })
  await client.request(path + '/' + id, 'PATCH', { action: 'start', version: 1 })
  await client.request(path + '/' + id + '/notes', 'POST', { text: 'Somente no prontuário', version: 0 })
  await client.request(path + '/' + id, 'PATCH', { action: 'finish', version: 2 })
  const saved = await saveReport(ctx, create)
  assert.deepEqual((await readReports(ctx)).current, saved)
  assert.deepEqual(await tutor.list('/reports'), [])
  const shared = await saveReport(ctx, { action: 'share', current: saved, tutorId: 'tutor-1' })
  assert.deepEqual(await tutor.list('/reports'), [shared])
  assert.doesNotMatch(JSON.stringify(shared), /Somente no prontuário/)
  assert.deepEqual(await other.list('/reports'), [])
  const edit = Object.freeze({ ...draft, summary: 'Correção preservada', reason: 'Texto revisto' })
  await assert.rejects(saveReport(ctx, { action: 'correct', current: saved, draft: edit }), { status: 409 })
  assert.equal(edit.summary, 'Correção preservada')
  assert.deepEqual((await readReports(ctx)).current, shared)
  const corrected = await saveReport(ctx, { action: 'correct', current: shared, draft: edit })
  assert.deepEqual(await tutor.list('/reports'), [])
  const newShare = await saveReport(ctx, { action: 'share', current: corrected, tutorId: 'tutor-2' })
  assert.deepEqual(await other.list('/reports'), [newShare])
  const revoked = await saveReport(ctx, { action: 'revoke', current: newShare })
  assert.equal(revoked.tutorId, null)
  assert.deepEqual(await other.list('/reports'), [])
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action LIKE 'patch%reports%'").get().n, 4)
})

test('recibos incompatíveis e falha de leitura não anunciam persistência', async () => {
  const record = {
    id: 'r',
    appointmentId: 'a',
    proId: 'p',
    childId: 'c',
    version: 1,
    tutorId: null,
    summary: draft.summary,
    guidance: draft.guidance,
    updatedAt: new Date().toISOString(),
  }
  const ctx = { childId: 'c', appointmentId: 'a', client: { user: { id: 'p' } } }
  for (const mismatch of [
    { tutorId: 'outro' },
    { childId: 'd' },
    { proId: 'q' },
    { version: 2 },
    { appointmentId: 'outro' },
    { guidance: null },
    { summary: 'Diferente' },
    { note: 'conteúdo privado' },
  ]) {
    ctx.client.request = async () => ({ ...record, ...mismatch })
    await assert.rejects(saveReport(ctx, { action: 'create', draft }))
  }
  ctx.client.request = async (_, method) => {
    if (method === 'POST') return record
    throw Error('Resposta perdida')
  }
  await assert.rejects(saveReport(ctx, { action: 'create', draft }), /Resposta perdida/)
  ctx.client.list = async () => [{ ...record, childId: 'd' }]
  await assert.rejects(readReports(ctx), /fora de contexto/)
})
