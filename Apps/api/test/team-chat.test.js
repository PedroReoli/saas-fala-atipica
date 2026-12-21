const assert = require('node:assert/strict')
const test = require('node:test')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

test(
  'conversa limita autores, papéis, vínculos, dados infantis e auditoria',
  { timeout: 90000 },
  async (t) => {
    const db = openDatabase(':memory:')
    const password = randomUUID()
    await seed(db, password)
    const { server, io } = createService(db)
    t.after(async () => {
      await io.close()
      db.close()
    })
    await once(server.listen(0, '127.0.0.1'), 'listening')
    const base = 'http://127.0.0.1:' + server.address().port + '/api/v1'
    async function request(path, token, body, status = 200) {
      const res = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify(body),
      })
      assert.equal(res.status, status)
      return (await res.json()).data
    }
    const login = async (id) =>
      (await request('/login', null, { email: id + '@example.invalid', password })).token
    const [pro, tutor, kid, peer, manager] = await Promise.all(
      ['pro-1', 'tutor-1', 'kid-1', 'pro-2', 'manager-1'].map(login),
    )
    const path = '/children/child-1/team'
    const grant = { first: 'pro-1', second: 'pro-2', channel: null, version: 0, termsVersion:'1' }
    await request(path, null, undefined, 401)
    await request(path, kid, undefined, 403)
    await request(path, manager, undefined, 403)
    await request(path, pro, grant, 403)
    await request(path, tutor, grant, 404)
    db.exec("INSERT INTO links VALUES('pro-2','child-1',NULL)")
    assert.deepEqual((await request(path, pro)).items, [])
    await request(path, tutor, { ...grant, second: 'pro-1' }, 404)
    await request(path,tutor,{...grant,termsVersion:undefined},400)
    await request(path,tutor,{...grant,termsVersion:'2'},400)
    const { channel } = await request(path, tutor, grant)
    await request(path, tutor, grant, 409)
    const chat = path + '/' + channel + '/messages'
    const post = { requestId: randomUUID(), content: 'Mensagem reservada' }
    await request(chat, tutor, undefined, 403)
    await request(chat, manager, undefined, 403)
    await request(chat, kid, post, 403)
    await request(chat.replace('child-1', 'child-2'), peer, undefined, 404)
    await request(chat, pro, { ...post, content: ' ' }, 400)
    await request(chat, pro, { ...post, sender: 'pro-2' }, 400)
    await Promise.all([request(chat, pro, post), request(chat, pro, post)])
    await request(chat, pro, { ...post, content: 'Outra' }, 409)
    const { items } = await request(chat, peer)
    assert.equal(items.length, 1)
    assert.equal(items[0].content, post.content)
    assert.deepEqual((await request(chat + '?before=' + items[0].seq, peer)).items, [])
    await request(path, tutor, { ...grant, channel, version: 1 })
    await request(chat, peer, undefined, 404)
    await request(path, tutor, grant, 409)
    const next = await request(path, tutor, { ...grant, version: 2 })
    const fresh = path + '/' + next.channel + '/messages'
    assert.deepEqual((await request(fresh, pro)).items, [])
    db.exec(
      "UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='pro-1'; UPDATE links SET revoked_at=NULL WHERE user_id='pro-1'",
    )
    await request(fresh, peer, undefined, 404)
    const again = await request(path, tutor, { ...grant, version: 4 })
    db.exec("UPDATE pro_licenses SET expires_at='2000-01-01T00:00:00.000Z' WHERE pro_id='pro-1'")
    assert.deepEqual((await request(path, peer)).items, [])
    db.exec("UPDATE pro_licenses SET expires_at='2099-01-01T00:00:00.000Z' WHERE pro_id='pro-1'")
    await request(path + '/' + again.channel + '/messages', peer, undefined, 404)
    const audits = db.prepare("SELECT * FROM audit WHERE action LIKE '%team%'").all()
    assert.ok(
      audits.some((a) => a.resource_id === channel && a.target_id === 'pro-2' && a.action.endsWith('.sent')),
    )
    assert.doesNotMatch(JSON.stringify(audits), /Mensagem reservada/)
  },
)
