import assert from 'node:assert/strict'
import test from 'node:test'
import { localInput, localSlot, orderedVisits, ReceiptError, writeVisit } from '../src/clinical/AgendaModel.ts'

const slot = { startsAt: '2027-01-12T14:00:00.000Z', durationMinutes: 30 }
const original = {
  id: 'a', childId: 'child-1', proId: 'pro-1', version: 1, state: 'planned',
  ...slot, endsAt: '2027-01-12T14:30:00.000Z', confirmed: false,
}
const path = '/children/child-1/appointments'
const decode = row => row
const create = { action: 'create', slot }

function service(...responses) {
  const calls = []
  const request = async (path, method = 'GET', body) => {
    calls.push({ path, method, body })
    const response = responses.shift()
    if (response instanceof Error) throw response
    return response
  }
  return { user: { id: 'pro-1' }, request, calls }
}

test('conversão local preserva data, hora e limites da duração', () => {
  const local = '2027-01-12T23:45'
  for (const minutes of ['5', '240']) {
    const value = localSlot(local, minutes)
    assert.equal(value.durationMinutes, Number(minutes))
    assert.equal(localInput(new Date(value.startsAt)), local)
  }
  for (const minutes of ['', '4', '241', '10.5', '2e1']) assert.equal(localSlot(local, minutes), null)
  for (const date of ['', '2027-02-30T15:00', '2027-02-02T24:00', '2027-02-12T23:45Z']) {
    assert.equal(localSlot(date, '30'), null)
  }
})

test('recusa tanto a hora inexistente quanto a duplicada no horário de verão', t => {
  const prior = process.env.TZ
  t.after(() => {
    if (prior === undefined) delete process.env.TZ
    else process.env.TZ = prior
  })
  process.env.TZ = 'America/New_York'
  assert.equal(localSlot('2026-03-08T02:30', '45'), null)
  assert.equal(localSlot('2026-11-01T01:30', '45'), null)
  assert.equal(localSlot('2026-11-01T02:30', '45').startsAt, '2026-11-01T07:30:00.000Z')
})

test('agendamento exige resposta confirmada também pela leitura individual', async () => {
  const api = service(original, original)
  assert.deepEqual(await writeVisit(api, original.childId, create, decode), original)
  assert.deepEqual(api.calls, [
    { path, method: 'POST', body: slot }, { path: path + '/a', method: 'GET', body: undefined },
  ])
})

test('não aceita recibos de outro vínculo, horário, versão ou estado', async () => {
  for (const mismatch of [{ childId: 'other' }, { proId: 'other' }, { version: 2 },
    { startsAt: original.endsAt }, { endsAt: original.startsAt }, { durationMinutes: 42 },
    { state: 'started' }, { confirmed: true }, { id: '..' }]) {
    const api = service({ ...original, ...mismatch })
    await assert.rejects(writeVisit(api, original.childId, create, decode), ReceiptError)
    assert.equal(api.calls.length, 1)
  }
  const api = service(original, { ...original, id: 'other' })
  await assert.rejects(writeVisit(api, original.childId, create, decode), ReceiptError)
})

test('reagendamento usa versão anterior e exige nova confirmação da família', async () => {
  const previous = { ...original, confirmed: true, version: 2 }
  const slot = { startsAt: original.endsAt, durationMinutes: 45 }
  const change = { previous, slot, action: 'reschedule' }
  const updated = { ...original, ...slot, version: 3, endsAt: '2027-01-12T15:15:00.000Z' }
  const api = service(updated, updated)
  assert.deepEqual(await writeVisit(api, previous.childId, change, decode), updated)
  assert.deepEqual(api.calls[0], { path: path + '/a', method: 'PATCH', body: { action: 'reschedule', version: 2, ...slot } })
  await assert.rejects(writeVisit(service({ ...updated, confirmed: true }), previous.childId, change, decode), ReceiptError)
})

test('iniciar, finalizar e cancelar respeitam estado, vínculo e versão', async () => {
  for (const [action, before, after] of [
    ['start','planned','started'], ['finish','started','finished'], ['cancel','planned','cancelled'],
  ]) {
    const previous = { ...original, state: before, confirmed: true }
    const saved = { ...previous, state: after, version: 2 }
    const api = service(saved, saved)
    await writeVisit(api, previous.childId, { action, previous }, decode)
    assert.deepEqual(api.calls[0].body, { action, version: 1 })
    const denied = service()
    await assert.rejects(writeVisit(denied, 'other', { action, previous }, decode), ReceiptError)
    await assert.rejects(writeVisit(denied, previous.childId, { action, previous: saved }, decode), ReceiptError)
    assert.equal(denied.calls.length, 0)
  }
})

test('não reenvia após conflito, perda de conexão ou falha na reconsulta', async () => {
  for (const replies of [[new Error('409')], [new Error('offline')], [original, new Error('offline')]]) {
    const api = service(...replies)
    await assert.rejects(writeVisit(api, original.childId, create, decode), /409|offline/)
    assert.equal(api.calls.filter(call => call.method === 'POST').length, 1)
  }
})

test('agenda prioriza atendimentos abertos, próximos horários e depois o histórico', () => {
  const rows = [{ ...original, state: 'finished' }, original, { ...original, state: 'started' }]
  assert.deepEqual(orderedVisits(rows, Date.parse(slot.startsAt)).map(row => row.state), ['started', 'planned', 'finished'])
  assert.equal(rows[0].state, 'finished')
})

test('repetir preserva hora civil na virada do ano e rejeita hora inexistente', async t => {
  const { nextWeek } = await import('../src/clinical/AgendaModel.ts')
  const prior = process.env.TZ
  t.after(() => {
    if (prior === undefined) delete process.env.TZ
    else process.env.TZ = prior
  })
  process.env.TZ = 'America/New_York'
  assert.equal(nextWeek('2026-12-28T15:00:00.000Z'), '2027-01-04T10:00')
  assert.equal(localSlot(nextWeek('2026-03-01T07:30:00.000Z'), '30'), null)
})
