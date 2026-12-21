const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { IncomingMessage, ServerResponse } = require('node:http')
const { Socket } = require('node:net')
const { z } = require('zod')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')

// Contratos de consumo congelados em e143462, independentes dos schemas da API atual.
const six = ['igual-diferente', 'cena-certa', 'adivinha', 'palavras', 'memoria-auditiva', 'monte-a-frase']
const id = z.string().regex(/^[\w-]{1,128}$/)
const person = z.strictObject({ id, name: z.string().min(1).max(120) })
const session = z.strictObject({
  token: z.string().regex(/^[\w-]{43}$/),
  expiresAt: z.iso.datetime(),
  user: person.extend({ role: z.enum(['kid', 'tutor', 'pro', 'manager']), email: z.email() }),
})
const round = z
  .strictObject({
    id: z.uuid(),
    requestId: z.uuid(),
    game: z.enum(six),
    category: z.string().min(1).max(60),
    level: z.int().min(1).max(100),
    correct: z.int().min(0).max(100),
    wrong: z.int().min(0).max(100),
    score: z.int().min(0).max(100),
    playedAt: z.iso.datetime(),
    seconds: z.int().min(0).max(86400),
  })
  .refine(
    (r) => r.correct + r.wrong <= 100 && r.score === Math.round((100 * r.correct) / (r.correct + r.wrong)),
  )
const family = z
  .strictObject({
    items: z.array(round).max(100),
    total: z.int().nonnegative(),
    average: z.int().min(0).max(100).nullable(),
    achievements: z.array(z.string()),
  })
  .refine(
    (data) =>
      data.items.length === Math.min(data.total, 100) && (data.total === 0) === (data.average === null),
  )
const professional = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      game: z.string(),
      playedAt: z.iso.datetime(),
      level: z.int(),
      correct: z.int(),
      wrong: z.int(),
    }),
  ),
  total: z.int(),
})

// Entrega mensagens ao Express sem ouvir em uma porta nem abrir conexão de rede.
function inject(app, url, token, body, method = body ? 'POST' : 'GET') {
  return new Promise((resolve, reject) => {
    const socket = new Socket()
    Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' })
    const req = new IncomingMessage(socket)
    const res = new ServerResponse(req)
    req.url = '/api' + url
    req.method = method
    if (token) req.headers.authorization = 'Bearer ' + token
    if (body) {
      const bytes = Buffer.from(JSON.stringify(body))
      req.headers['content-type'] = 'application/json'
      req.headers['content-length'] = String(bytes.length)
      req.push(bytes)
    }
    req.push(null)
    res.end = (chunk) => {
      try {
        const data = JSON.parse(String(chunk))
        res.emit('finish')
        resolve({ status: res.statusCode, ...data })
      } catch (error) {
        reject(error)
      } finally {
        socket.destroy()
      }
      return res
    }
    app(req, res, reject)
  })
}

test(
  'contratos v1 anteriores, reenvio das seis atividades e limites do Tutors',
  { timeout: 60000 },
  async (t) => {
    const db = openDatabase(':memory:')
    const { app, io } = createService(db)
    t.after(async () => {
      await io.close()
      db.close()
    })
    const password = randomUUID()
    await seed(db, password)
    async function send(path, token, body, status = 200) {
      const reply = await inject(app, '/v1' + path, token, body)
      assert.equal(reply.status, status, path)
      return reply.data
    }
    async function login(role) {
      const email = role + '-1@example.invalid'
      const value = session.parse(await send('/login', null, { email, password }))
      assert.equal(value.user.role, role)
      assert.ok(Date.parse(value.expiresAt) > Date.now())
      return value.token
    }
    const kid = await login('kid'),
      tutor = await login('tutor'),
      pro = await login('pro'),
      manager = await login('manager')
    const children = z
      .array(person)
      .length(1)
      .parse((await send('/children?limit=2', kid)).items)
    const path = '/children/' + children[0].id + '/attempts'
    const organizations = await send('/organizations?limit=100&offset=0', manager)
    z.array(person.extend({ role: z.enum(['owner', 'manager', 'pro']) }))
      .length(1)
      .parse(organizations.items)
    assert.equal(family.parse(await send(path + '?limit=100', tutor)).average, null)
    for (const game of six) {
      const body = {
        game,
        requestId: randomUUID(),
        category: 'animais',
        level: 1,
        correct: 3,
        wrong: 1,
        seconds: 12,
        playedAt: new Date().toISOString(),
      }
      const receipt = round.parse(await send(path, kid, body))
      assert.deepEqual(receipt, { ...body, id: receipt.id, score: 75 })
      assert.deepEqual(await send(path, kid, body), receipt)
      await send(path, kid, { ...body, wrong: 2 }, 409)
    }
    const prior = family.parse(await send(path + '?limit=100', tutor))
    assert.equal(prior.total, 6)
    assert.equal(prior.average, 75)
    assert.equal(professional.parse(await send(path + '?limit=20&offset=0', pro)).total, 6)
    const body = {
      game: 'casa-das-rimas',
      requestId: randomUUID(),
      category: 'rimas',
      level: 1,
      correct: 2,
      wrong: 1,
      seconds: 15,
      playedAt: new Date().toISOString(),
    }
    await send(path, undefined, body, 401)
    await send(path, tutor, body, 403)
    await send(path, pro, body, 403)
    await send(path, kid, { ...body, userId: 'kid-1' }, 400)
    assert.equal(db.prepare('SELECT count(*) n FROM attempts').get().n, 6)
    await send(path, kid, body)
    assert.equal(professional.parse(await send(path + '?limit=20&offset=0', pro)).total, 7)
    const mixed = await send(path + '?limit=100', tutor)
    assert.equal(mixed.total, 7)
    const previous = family.safeParse(mixed)
    assert.equal(previous.success, false)
    const currentIndex = mixed.items.findIndex((row) => row.game === body.game)
    assert.ok(currentIndex >= 0)
    assert.deepEqual(previous.error.issues.map((issue) => issue.path), [['items', currentIndex, 'game']])
    assert.deepEqual(await send('/logout', kid, {}), { revoked: true })
    await send(path, kid, body, 401)
  },
)

const legacy = [
  'POST /auth/login',
  'GET /auth/me',
  'POST /auth/logout',
  'POST /kids/progress',
  'GET /kids/progress/sample',
  'GET /kids/games',
  'GET /kids/achievements/sample',
  'GET /kids/reminders/sample',
  'PUT /kids/reminder/sample/read',
  'GET /tutors/profile/sample',
  'GET /tutors/children/sample',
  'GET /tutors/progress/sample',
  'GET /tutors/reports/sample',
  'GET /tutors/tips',
  'GET /tutors/support',
  'GET /tutors/settings/sample',
  'PUT /tutors/settings/sample',
  'GET /tutors/agendas/sample',
  'GET /tutors/child/sample',
  'GET /tutors/devices/sample',
  'PUT /tutors/agenda/sample/confirmar',
  'POST /pro/patient',
  'GET /pro/sessions',
  'GET /pro/dashboard/sample',
  'GET /pro/patients',
  'GET /pro/patient/sample',
  'POST /pro/session',
  'GET /pro/reports/sample',
  'PUT /pro/patient/sample',
  'GET /pro/medications',
  'POST /pro/medication',
  'GET /pro/agendas/sample',
  'POST /pro/agenda',
  'POST /pro/reminder',
  'PUT /pro/agenda/sample',
  'POST /pro/partnership-token',
  'POST /pro/claim-partnership',
  'GET /pro/partnerships/sample',
  'GET /pro/my-tokens/sample',
  'GET /sync/status',
  'POST /sync/force',
  'GET /sync/history',
]
test('as 42 operações do MVP continuam indisponíveis, inclusive com sessão v1', async (t) => {
  const db = openDatabase(':memory:')
  const { app, io } = createService(db)
  t.after(async () => {
    await io.close()
    db.close()
  })
  const password = randomUUID()
  await seed(db, password)
  const { token } = session.parse(
    (await inject(app, '/v1/login', null, { email: 'pro-1@example.invalid', password })).data,
  )
  assert.equal(new Set(legacy).size, 42)
  const changes = () => db.prepare('SELECT total_changes() n').get().n
  const before = changes()
  for (const entry of legacy) {
    const [method, path] = entry.split(' ')
    for (const auth of [undefined, token]) {
      const response = await inject(
        app,
        path,
        auth,
        method === 'GET' ? undefined : { name: 'Teste', userId: 'pro-1' },
        method,
      )
      assert.equal(response.status, 404, entry)
      assert.equal(response.error.code, 'NOT_FOUND')
      assert.equal(response.data, undefined)
    }
  }
  assert.equal(changes(), before)
})
