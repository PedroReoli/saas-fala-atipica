const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
async function account(name, password) {
  let token
  async function call(path, body, method = body ? 'POST' : 'GET') {
    const response = await fetch('http://127.0.0.1:18309/api/v1' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(body),
    })
    assert.equal(response.ok, true, method + ' ' + path + ' ' + response.status)
    return (await response.json()).data
  }
  token = (await call('/login', { email: name + '@example.invalid', password })).token
  return call
}
async function family(password) {
  const pro = await account('pro-1', password)
  const kid = await account('kid-1', password)
  const prefix = '/children/child-1/'
  const playedAt = new Date().toISOString()
  await kid(prefix + 'attempts', {
    requestId: randomUUID(),
    category: 'animais',
    game: 'palavras',
    correct: 2,
    wrong: 1,
    seconds: 69,
    playedAt,
    level: 1,
  })
  const appointments = prefix + 'appointments'
  const meeting = (days) =>
    pro(appointments, { startsAt: new Date(Date.now() + 86400000 * days).toISOString(), durationMinutes: 30 })
  const future = await meeting(2)
  for (const shared of [true, false]) {
    const { id } = await meeting(shared ? -1 : -2)
    await pro(appointments + '/' + id, { version: 1, action: 'start' }, 'PATCH')
    await pro(appointments + '/' + id, { version: 2, action: 'finish' }, 'PATCH')
    await pro(prefix + 'reports', {
      appointmentId: id,
      summary: shared ? 'Lemos uma história juntos.' : 'Resumo reservado',
      ...(shared ? { guidance: 'Escolham um livro para ler juntos.', tutorId: 'tutor-1' } : {}),
    })
  }
  return { pro, future }
}
module.exports = { account, family }
