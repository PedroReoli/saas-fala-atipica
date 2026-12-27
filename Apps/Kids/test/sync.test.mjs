import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { ApiError, createClient } from '../src/sync/client.ts'

const base = 'https://kids.example.invalid/api'
const session = {
  token: 'x'.repeat(43), userId: 'kid-1', childId: 'child-1', name: 'Perfil sintético',
  expiresAt: new Date(Date.now() + 3600000).toISOString(),
}
const round = (playedAt = '2026-12-01T10:00:00.000Z') => ({
  requestId: randomUUID(), game: 'palavras', level: 1, category: 'Frutas',
  correct: 0, wrong: 1, seconds: 30, playedAt,
})
const success = data => Response.json({ data })
const receipt = body => success({ ...JSON.parse(body), id: randomUUID(), score: 0 })
const check = status => error => error instanceof ApiError && error.status === status

function memory() {
  const records = new Map()
  return {
    records,
    getAllKeys: async () => [...records.keys()],
    getItem: async key => records.get(key) ?? null,
    setItem: async (key, value) => { records.set(key, value) },
    removeItem: async key => { records.delete(key) },
  }
}

test('login exige perfil infantil, vínculo único e revoga a sessão rejeitada', async () => {
  for (const [role, count] of [['pro', 1], ['kid', 0], ['kid', 2], ['kid', 1]]) {
    const paths = []
    const client = createClient(base, memory(), async (url, options) => {
      const path = url.slice((base + '/v1').length)
      paths.push(path)
      if (path === '/login') {
        assert.equal(JSON.parse(options.body).email, 'kid@example.invalid')
        return success({ user: { id: session.userId, role }, token: session.token, expiresAt: session.expiresAt })
      }
      assert.equal(options.headers.Authorization, 'Bearer ' + session.token)
      if (path === '/children?limit=2') return success({ items: Array(count).fill({ id: session.childId, name: session.name }) })
      if (path === '/logout') return success({ revoked: true })
      if (path === '/children/child-1/attempts?limit=1') return success({ total: 0, achievements: [] })
      throw new Error('Rota inesperada')
    })
    const auth = client.login(' kid@example.invalid ', randomUUID())
    if (role !== 'kid' || count !== 1) await assert.rejects(auth, check(403))
    else {
      assert.deepEqual(await auth, session)
      assert.deepEqual(await client.history(session), { total: 0, achievements: [] })
      await client.logout(session)
    }
    assert.equal(paths.at(-1), '/logout')
    if (role !== 'kid') assert.deepEqual(paths, ['/login', '/logout'])
  }
})

test('sem rede e após reinício, fila permanece isolada por origem, conta e criança', async () => {
  const storage = memory()
  const client = createClient(base, storage, async () => { throw new Error('erro privado') })
  const item = round()
  await client.enqueue(session, { ...item, token: session.token })
  await assert.rejects(client.sync(session), check(0))
  const reboot = createClient(base, storage, fetch)
  assert.deepEqual(await reboot.loadPending({ ...session, token: 'outro' }), [item])
  assert.deepEqual(await reboot.loadPending({ ...session, childId: 'child-2' }), [])
  assert.deepEqual(await reboot.loadPending({ ...session, userId: 'kid-2' }), [])
  assert.deepEqual(await createClient(base + '2', storage, fetch).loadPending(session), [])
  assert.ok(!JSON.stringify([...storage.records]).includes(session.token))
})

test('perda da confirmação e falha de remoção preservam o identificador para repetição', async () => {
  const storage = memory()
  const saved = new Map()
  let sent = 0
  const client = createClient(base, storage, async (_, { body }) => {
    const item = JSON.parse(body)
    if (!saved.has(item.requestId)) saved.set(item.requestId, { ...item, id: randomUUID(), score: 0 })
    if (++sent === 1) throw new Error('Resposta perdida')
    return success(saved.get(item.requestId))
  })
  const value = round()
  await Promise.all([client.enqueue(session, value), client.enqueue(session, value)])
  await assert.rejects(client.enqueue(session, { ...value, seconds: 12 }), check(409))
  await assert.rejects(client.sync(session), check(0))
  const remove = storage.removeItem
  storage.removeItem = async () => { throw new Error('indisponível') }
  await assert.rejects(client.sync(session), check(507))
  assert.deepEqual(await client.loadPending(session), [value])
  storage.removeItem = remove
  await client.sync(session)
  assert.equal(sent, 3)
  assert.equal(saved.size, 1)
  assert.deepEqual(await client.loadPending(session), [])
})

test('sincronizações simultâneas serializam envios sem perder uma rodada recebida durante a rede', async () => {
  const storage = memory()
  const start = Promise.withResolvers()
  const ack = Promise.withResolvers()
  const sent = []
  const client = createClient(base, storage, async (_, { body }) => {
    sent.push(JSON.parse(body))
    start.resolve()
    await ack.promise
    return receipt(body)
  })
  const first = round()
  const second = round()
  await client.enqueue(session, first)
  const running = client.sync(session)
  await start.promise
  await client.enqueue(session, second)
  const another = client.sync(session)
  ack.resolve()
  await Promise.all([running, another])
  assert.deepEqual(sent, [first, second])
  assert.deepEqual(await client.loadPending(session), [])
})

test('resposta incorreta, sessão expirada e falha parcial conservam somente itens não confirmados', async () => {
  const storage = memory()
  const first = round()
  const last = round('2026-12-02T10:00:00.000Z')
  const client = createClient(base, storage, async (_, { body }) =>
    JSON.parse(body).requestId === first.requestId ? receipt(body) : receipt(JSON.stringify(first)))
  await client.enqueue(session, last)
  await client.enqueue(session, first)
  await assert.rejects(client.sync(session), check(502))
  assert.deepEqual(await client.loadPending(session), [last])
  await assert.rejects(client.sync({ ...session, expiresAt: '2020-01-01T00:00:00Z' }), check(401))
  for (const status of [400, 401, 403, 404, 409, 429, 503]) {
    const failed = createClient(base, storage, async () => new Response('mensagem privada', { status }))
    await assert.rejects(failed.sync(session), error => check(status)(error) && !error.message.includes('privada'))
    assert.deepEqual(await failed.loadPending(session), [last])
  }
})

test('dados corrompidos ou gravação local indisponível não simulam sucesso', async () => {
  const storage = memory()
  const client = createClient(base, storage, async () => { throw new Error('Envio inesperado') })
  await assert.rejects(client.enqueue(session, { ...round(), wrong: 0 }), check(400))
  await client.enqueue(session, round())
  const [key] = storage.records.keys()
  storage.records.set(key, '{')
  await assert.rejects(client.sync(session), check(507))
  assert.equal(storage.records.get(key), '{')
  storage.setItem = async () => { throw new Error('falha local') }
  await assert.rejects(client.enqueue(session, round()), check(507))
})

test('tempo de espera limita a falha de rede e libera o próximo envio', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const storage = memory()
  const start = Promise.withResolvers()
  let calls = 0
  const client = createClient(base, storage, async (_, { body, signal }) => {
    if (++calls > 1) return receipt(body)
    return new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(new Error('tempo excedido')))
      start.resolve()
    })
  })
  const item = round()
  await client.enqueue(session, item)
  const pending = assert.rejects(client.sync(session), check(0))
  await start.promise
  t.mock.timers.tick(12001)
  await pending
  assert.deepEqual(await client.loadPending(session), [item])
  await client.sync(session)
  assert.deepEqual(await client.loadPending(session), [])
})

test('resposta truncada e histórico incompleto não se tornam confirmações ou listas vazias', async () => {
  const storage = memory()
  const item = round()
  const client = createClient(base, storage, async (_, { method }) =>
    method === 'POST' ? new Response('{') : success({ total: 1 }))
  await client.enqueue(session, item)
  await assert.rejects(client.sync(session), check(502))
  await assert.rejects(client.history(session), check(502))
  assert.deepEqual(await client.loadPending(session), [item])
})

test('contador reflete somente rodadas restantes após uma gravação parcial', async () => {
  const counts = []
  const first = round()
  const last = round('2026-12-02T10:00:00.000Z')
  const client = createClient(base, memory(), async (_, { body }) =>
    JSON.parse(body).requestId === first.requestId ? receipt(body) : new Response(null, { status: 503 }))
  await client.enqueue(session, first)
  await client.enqueue(session, last)
  await assert.rejects(client.syncProgress(session, n => counts.push(n)), check(503))
  assert.deepEqual(counts, [2, 1])
  assert.deepEqual(await client.loadPending(session), [last])
})

test('reconta nova rodada salva durante falha de histórico e preserva erro de sessão', async () => {
  const storage = memory()
  const counts = []
  const client = createClient(base, storage, async () => {
    await client.enqueue(session, round())
    return new Response(null, { status: 503 })
  })
  await assert.rejects(client.syncProgress(session, n => counts.push(n)), check(503))
  assert.deepEqual(counts, [0, 1])
  const expired = createClient(base, storage, async () => {
    storage.getAllKeys = async () => { throw Error('local') }
    return new Response(null, { status: 401 })
  })
  await assert.rejects(expired.syncProgress(session, () => {}), check(401))
})

test('primeiro acesso usa convite no corpo, confirma vínculo e encerra sessão se recusado', async () => {
  for (const status of [200, 404, 409]) {
    const calls = []
    const code = 'c'.repeat(43)
    const client = createClient(base, memory(), async (url, options) => {
      const path = url.slice((base + '/v1').length)
      calls.push(path)
      if (path === '/login')
        return success({ user: { id: session.userId, role: 'kid' }, token: session.token, expiresAt: session.expiresAt })
      if (path === '/invitations/accept') {
        assert.equal(options.headers.Authorization, 'Bearer ' + session.token)
        assert.deepEqual(JSON.parse(options.body), { code })
        return status === 200 ? success({ id: session.childId, name: session.name }) : new Response(null, { status })
      }
      if (path === '/logout') return success({ revoked: true })
      if (path === '/children?limit=2') return success({ items: [{ id: session.childId, name: session.name }] })
      throw Error('Rota inesperada')
    })
    await assert.rejects(client.login('kid@example.invalid', randomUUID(), 'curto'), check(400))
    assert.deepEqual(calls, [])
    const result = client.login('kid@example.invalid', randomUUID(), ' ' + code + ' ')
    if (status === 200) assert.deepEqual(await result, session)
    else await assert.rejects(result, check(status))
    assert.deepEqual(calls, ['/login', '/invitations/accept', status === 200 ? '/children?limit=2' : '/logout'])
  }
})

test('consulta dificuldade da criança, valida limites e não envia a sessão na URL', async () => {
  for (const [min, max, adaptive] of [[1,2,true], [0,1,false], [1,4,true], [2,1,false], [2,2,1]]) {
    const client = createClient(base, memory(), async (url, req) => {
      assert.equal(url, base + '/v1/children/child-1/practice/difficulty')
      assert.equal(req.headers.Authorization, 'Bearer ' + session.token)
      return success({min,max,adaptive})
    })
    if (min === 1 && max === 2) assert.deepEqual(await client.difficulty(session), { min,max,adaptive })
    else await assert.rejects(client.difficulty(session),check(502))
    await assert.rejects(client.difficulty({...session, expiresAt:'2000-01-01T00:00:00Z'}),check(401))
  }
})

test('sincronização varre a fila uma vez antes do envio e outra para reconciliar o histórico', async () => {
  let scans = 0
  const storage = memory()
  const keys = storage.getAllKeys
  storage.getAllKeys = () => { scans++; return keys() }
  const client = createClient(base, storage, async (_, req) =>
    req.method === 'POST' ? receipt(req.body) : success({ total:1, achievements:[] }))
  const counts = []
  await client.enqueue(session, round())
  await client.syncProgress(session, value => counts.push(value))
  assert.equal(scans, 2)
  assert.deepEqual(counts, [1,0])
})

test('90 dias sem rede, perda do recibo e retomada preservam ordem e outras contas', async () => {
  const storage = memory()
  const ledger = new Map()
  const second = { ...session, userId: 'kid-2', childId: 'child-2' }
  const other = round()
  const rows = Array.from({ length: 90 }, (_, day) => round(new Date(Date.UTC(2025, 0, day + 1)).toISOString()))
  const offline = createClient(base, storage, async () => { throw Error('Offline') })
  await offline.enqueue(second, other)
  for (const item of [...rows].reverse()) await offline.enqueue(session, item)
  await assert.rejects(offline.sync(session), check(0))
  assert.deepEqual(await offline.loadPending(session), rows)

  let lost = true
  const sent = []
  async function receive(url, options) {
    assert.equal(url, base + '/v1/children/child-1/attempts')
    const item = JSON.parse(options.body)
    sent.push(item.requestId)
    if (!ledger.has(item.requestId)) ledger.set(item.requestId, { ...item, id: randomUUID(), score: 0 })
    if (lost && ledger.size === 45) {
      lost = false
      throw Error('Conexão interrompida depois da gravação')
    }
    return success(ledger.get(item.requestId))
  }

  const reconnect = createClient(base, storage, receive)
  await assert.rejects(reconnect.sync(session), check(0))
  assert.deepEqual(await reconnect.loadPending(session), rows.slice(44))
  const restarted = createClient(base, storage, receive)
  await restarted.sync({ ...session, token: 'y'.repeat(43) })
  assert.deepEqual([...ledger.keys()], rows.map(item => item.requestId))
  assert.equal(sent.length, 91)
  assert.equal(sent[44], sent[45])
  assert.deepEqual(await restarted.loadPending(session), [])
  assert.deepEqual(await restarted.loadPending(second), [other])
})
