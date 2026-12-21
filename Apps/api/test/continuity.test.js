const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test('substituição com a equipe cheia e licença suspensa', { timeout: 90000 }, async t => {
  const db = openDatabase(':memory:')
  const password = randomUUID()
  await seed(db, password)
  const { server, io } = createService(db)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await io.close()
    db.close()
  })
  const origin = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  async function api(path, token, body, expected = 200, method = body ? 'POST' : 'GET') {
    const response = await fetch(origin + path, {
      method, headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const result = await response.json()
    assert.equal(response.status, expected, path + ' ' + (result.error?.code ?? ''))
    if (expected !== 200) assert.equal(result.data, undefined)
    return result.data
  }
  const login = async id => (await api('/login', null, { email: id + '@example.invalid', password })).token
  const first = await login('tutor-1')
  const second = await login('tutor-2')
  const incoming = await login('pro-2')
  const prior = await login('pro-1')
  const path = '/continuity'
  const data = { childId: 'child-1', outgoing: 'pro-1', email: 'pro-2@example.invalid', consent: true }
  const accept = (code, expected, token = incoming) => api('/invitations/accept', token, { code }, expected)
  const cancel = (requestId, token, expected) => api(path, token, { childId: data.childId, requestId }, expected, 'DELETE')
  const scope = '/children/child-1/attempts'
  const slots = () => db.prepare(`SELECT count(*) n FROM links l JOIN users u ON u.id=l.user_id
    WHERE u.role='pro' AND l.child_id='child-1' AND l.revoked_at IS NULL`).get().n

  await t.test('exige autorização explícita e vínculo da família sem revelar dados de outra equipe', async () => {
    await api(path, null, undefined, 401)
    await api(path, prior, undefined, 403)
    await api(path, second, data, 404)
    await api(path, first, { ...data, consent: false }, 400)
    await api(path, first, { ...data, outgoing: null }, 409)
    await api(path, first, { ...data, outgoing: 'pro-2' }, 409)
    const { items } = await api(path, first)
    assert.deepEqual(items, [{
      id: 'child-1', name: 'Criança 1', pending: null,
      team: [{ id: 'pro-1', name: 'Perfil pro-1', active: true }],
    }])
  })
  await t.test('troca cancelada, vencida, destinada a outra pessoa ou após saída do responsável não vale', async () => {
    const request = await api(path, first, data)
    await api(path, first, data, 409)
    await accept(request.code, 404, prior)
    await cancel(request.requestId, second, 404)
    await cancel(randomUUID(), first, 404)
    await cancel(request.requestId, first, 200)
    await accept(request.code, 404)
    const expired = await api(path, first, data)
    db.exec('UPDATE care_transfers SET expires=1')
    await accept(expired.code, 404)
    const denied = await api(path, first, data)
    db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='tutor-1'")
    db.exec("UPDATE links SET revoked_at=NULL WHERE user_id='tutor-1'")
    await accept(denied.code, 404)
    assert.equal(slots(), 1)
  })
  await t.test('sem acesso clínico ainda permite autorizar troca na quinta vaga e reconfirma licença no aceite', async () => {
    for (let i = 3; i <= 6; i++) {
      const id = 'pro-' + i
      db.prepare("INSERT INTO users VALUES (?,?,?,'pro','inutilizavel')").run(id, id + '@example.invalid', id)
      db.prepare("INSERT INTO links VALUES (?,'child-1',NULL)").run(id)
    }
    db.exec("UPDATE pro_licenses SET status='suspended',expires_at=NULL WHERE pro_id='pro-1'")
    await api(scope, first, undefined, 404)
    await api(scope, incoming, undefined, 404)
    const { code } = await api(path, first, data)
    assert.equal(slots(), 5)
    assert.ok((await api(path, first)).items[0].team.every(p => !p.active))
    db.exec("UPDATE pro_licenses SET expires_at='2020-01-01T00:00:00.000Z' WHERE pro_id='pro-2'")
    await accept(code, 403)
    db.exec("UPDATE pro_licenses SET expires_at='2099-01-01T00:00:00.000Z' WHERE pro_id='pro-2'")
    db.exec(`CREATE TRIGGER reject_transfer BEFORE INSERT ON audit
      WHEN NEW.action LIKE '%.transfer' BEGIN SELECT RAISE(ABORT,'rollback'); END`)
    await accept(code, 500)
    assert.equal(slots(), 5)
    assert.ok((await api(path, first)).items[0].pending)
    db.exec('DROP TRIGGER reject_transfer')
    assert.equal((await accept(code, 200)).id, 'child-1')
    await accept(code, 404)
    assert.equal(slots(), 5)
    await api(scope, first)
    await api(scope, incoming)
    db.exec("UPDATE pro_licenses SET status='active',expires_at='2099-01-01T00:00:00.000Z' WHERE pro_id='pro-1'")
    await api(scope, prior, undefined, 404)
    const audit = db.prepare("SELECT * FROM audit WHERE action LIKE '%.transfer'").all()
    assert.equal(audit.length, 1)
    assert.equal(audit[0].target_id, data.outgoing)
    assert.equal(audit[0].resource_id, data.childId)
    assert.equal(audit[0].actor_id, 'pro-2')
    assert.ok(!JSON.stringify(db.prepare('SELECT * FROM audit').all()).includes(code))
  })
})
