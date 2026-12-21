const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { createService } = require('../server')

test('controle de operação, isolamento, revogação e retenção seletiva', async (t) => {
  const db = openDatabase(':memory:')
  const password = randomUUID()
  await seed(db, password)
  const credentials = { email: 'admin@example.invalid', password }
  await bootstrapAdmin(db, credentials)
  const { io, server } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  async function request(path, token, body, status = 200, method = body ? 'POST' : 'GET') {
    const r = await fetch(origin + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    })
    const result = await r.json()
    assert.equal(r.status, status, path + ' ' + JSON.stringify(result.error))
    return result.data
  }
  const admin = (await request('/admin/login', null, credentials)).token
  const login = async (id) =>
    (await request('/login', null, { email: id + '@example.invalid', password })).token
  const pro = await login('pro-1'),
    tutor = await login('tutor-1'),
    peer = await login('pro-2')
  const path = '/admin/control'
  const change = (revision, action, status) => request(path, admin, { revision, action }, status)
  await request(path, pro, undefined, 401)
  const snapshot = await request(path, admin)
  assert.equal(snapshot.sessions, 3)
  assert.equal(snapshot.freeBytes, null)
  const incident = { kind: 'incident', severity: 'critical', category: 'privacy', correlation: randomUUID() }
  const opened = await change(0, incident)
  assert.equal(opened.open, 1)
  await change(0, incident, 409)
  assert.equal((await change(1, { kind: 'resolve', id: opened.incidents[0].id })).open, 0)
  const schedule = {
    kind: 'schedule',
    start: new Date(Date.now() - 1000).toISOString(),
    end: new Date(Date.now() + 60000).toISOString(),
  }
  await change(2, schedule)
  await request('/children', pro, undefined, 503)
  await request('/privacy', tutor)
  assert.equal((await change(3, { kind: 'cancel' })).failures[0].operation, '/api/v1/children')
  await request('/children', pro)
  const toggle = { kind: 'switch', feature: 'team', proId: 'pro-1', enabled: false }
  await change(4, toggle)
  const team = '/children/child-1/team'
  await request(team, pro, undefined, 403)
  db.exec("INSERT INTO links VALUES('pro-2','child-1',NULL)")
  await request(team, peer)
  await change(5, { ...toggle, enabled: true })
  const { channel } = await request(team, tutor, {
    first: 'pro-1',
    second: 'pro-2',
    version: 0,
    channel: null,
    termsVersion: '1',
  })
  const chat = team + '/' + channel + '/messages'
  await request(chat, pro, { content: 'Apenas a dupla lê', requestId: randomUUID() })
  await request('/permissions', pro, undefined, 403)
  const history = await request('/permissions', tutor)
  assert.equal(history.items[0].version, '1')
  assert.ok(history.items[0].notice.includes('Autorizo'))
  await request('/permissions/' + channel, tutor, undefined, 200, 'DELETE')
  await request(chat, peer, undefined, 404)
  assert.equal((await change(6, { kind: 'retention', days: 7 })).eligible, 0)
  db.exec("UPDATE team_channels SET closed_at=datetime('now','-8 days')")
  await change(7, { kind: 'purge', expected: 2, confirmed: true }, 409)
  assert.equal((await change(7, { kind: 'purge', expected: 1, confirmed: true })).eligible, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM team_messages').get().n, 0)
  await change(8, { kind: 'revoke', userId: 'pro-1' })
  await request('/children', pro, undefined, 401)
  const deletion = await request('/privacy', tutor, { kind: 'remove' })
  const redact = { kind: 'redact', userId: 'tutor-1', requestId: deletion.id, confirmed: true }
  await change(9, redact, 409)
  await request('/admin/privacy/' + deletion.id, admin, { action: 'review' }, 200, 'PATCH')
  await request('/admin/privacy/' + deletion.id, admin, { action: 'answered' }, 200, 'PATCH')
  db.exec("INSERT INTO blocked_accounts(user_id) VALUES ('tutor-1')")
  await change(9, redact, 409)
  db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='tutor-1'")
  await change(9, redact)
  assert.equal(db.prepare("SELECT name FROM users WHERE id='tutor-1'").get().name, 'Conta desativada')
  await request('/admin/accounts/tutor-1', admin, { blocked: false }, 409, 'PATCH')
  await change(10, redact, 409)
  const inspection = await change(10, { kind: 'inspect', check: 'database' })
  assert.equal(inspection.jobs[0].state, 'queued')
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM audit').all()), /Apenas a dupla lê/)
})

test('verificação em segundo plano serializa o trabalho e identifica perda de travas', async (t) => {
  const { queue } = require('../src/core/inspection')
  const { mkdtempSync, rmSync } = require('node:fs')
  const { join } = require('node:path')
  const dir = mkdtempSync(join(require('node:os').tmpdir(), 'inspect-'))
  const db = openDatabase(join(dir, 'synthetic.sqlite'))
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const jobs = queue(db)
  assert.equal(jobs.add('database', randomUUID()), true)
  assert.equal(jobs.add('database', randomUUID()), false)
  assert.equal(jobs.add('audit', randomUUID()), true)
  const done = async () => {
    const deadline = Date.now() + 15000
    while (jobs.history().some((job) => ['running', 'queued'].includes(job.state))) {
      assert.ok(Date.now() < deadline)
      await new Promise((resolve) => setTimeout(resolve, 30))
    }
  }
  await done()
  assert.deepEqual(
    jobs.history().map((job) => job.state),
    ['passed', 'passed'],
  )
  db.exec('DROP TRIGGER audit_no_delete')
  jobs.add('audit', randomUUID())
  await done()
  assert.equal(jobs.history()[0].state, 'failed')
})
