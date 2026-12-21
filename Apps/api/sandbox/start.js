const { randomBytes } = require('node:crypto')
const { once } = require('node:events')
const express = require('express')
const helmet = require('helmet')
const { rateLimit } = require('express-rate-limit')
const { createService } = require('../server')
const { openDatabase } = require('../src/core/db')
const { seed } = require('../src/seed')
const { bootstrapAdmin } = require('../src/core/admin-auth')

const { config, populate, faults } = require('./lab')
const host = '127.0.0.1'
const lifetime = 60 * 60 * 1000
const profiles = ['pro-1', 'tutor-1', 'kid-1', 'manager-1', 'pro-2', 'tutor-2', 'kid-2', 'manager-2', 'admin']

async function scenario(options = config.parse({})) {
  const db = openDatabase(':memory:')
  try {
    db.exec('PRAGMA temp_store=MEMORY')
    const password = randomBytes(24).toString('base64url')
    await seed(db, password)
    await bootstrapAdmin(db, { email: 'admin@example.invalid', password })
    populate(db, options)
    const { app, contract, io } = createService(db)
    contract.info.title = 'FalaAtípica · Sandbox em memória'
    contract.info.description =
      'Somente dados fictícios. As gravações duram até a redefinição ou o encerramento.'
    contract.paths['/api/v1/children'].post.requestBody.content['application/json'].example = {
      name: 'Criança de teste',
    }
    return {
      app,
      options,
      simulate: faults(options.fault),
      contract,
      password,
      close: async () => {
        await io.close()
        db.close()
      },
    }
  } catch (error) {
    db.close()
    throw error
  }
}

async function start() {
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? 'development'))
    throw Error('Sandbox disponível apenas em desenvolvimento ou teste.')
  const port = Number(process.env.SANDBOX_PORT ?? 3011)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('SANDBOX_PORT inválida.')
  // O executável roda em processo próprio. Nunca carregar .env, identidades externas ou segredos reais.
  for (const key of Object.keys(process.env)) if (key.startsWith('FALA_')) delete process.env[key]
  process.env.NODE_ENV ??= 'development'
  let current = await scenario()
  const app = express()
  const expiresAt = Date.now() + lifetime
  let busy = false
  let active = 0
  let closing = false
  app.disable('x-powered-by')
  app.use(
    helmet({
      strictTransportSecurity: false,
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
        },
      },
    }),
  )
  app.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Fala-Environment': 'sandbox' })
    const address = host + ':' + req.socket.localPort
    if (
      req.get('host') !== address ||
      (req.get('origin') && req.get('origin') !== 'http://' + address) ||
      ['cross-site', 'same-site'].includes(req.get('sec-fetch-site'))
    )
      return res.sendStatus(403)
    if (closing || Date.now() >= expiresAt) return res.sendStatus(410)
    if (busy) return res.sendStatus(503)
    next()
  })
  app.get('/', (req, res) => res.redirect('/api/docs/'))
  app.get(['/api/docs', '/api/docs/'], (req, res) => res.sendFile('index.html', { root: __dirname }))
  for (const file of ['panel.js', 'panel.css'])
    app.get('/sandbox/' + file, (req, res) => res.sendFile(file, { root: __dirname }))
  app.use('/sandbox', rateLimit({ windowMs: 60000, limit: 30 }), (req, res, next) => {
    if (req.get('X-Fala-Sandbox') !== '1') return res.sendStatus(403)
    next()
  })
  app.get('/sandbox/status', (req, res) => res.json({ expiresAt, ...current.options }))
  app.post('/sandbox/profile/:id', (req, res) => {
    if (!profiles.includes(req.params.id)) return res.sendStatus(404)
    res.json({ email: req.params.id + '@example.invalid', password: current.password })
  })
  app.post(
    '/sandbox/reset',
    express.json({ limit: '1kb', inflate: false }),
    rateLimit({ windowMs: 60000, limit: 5 }),
    async (req, res) => {
      if (active) return res.sendStatus(409)
      const parsed = config.safeParse(req.body ?? {})
      if (!parsed.success) return res.sendStatus(400)
      busy = true
      try {
        const next = await scenario(parsed.data)
        const previous = current
        current = next
        await previous.close()
        res.sendStatus(204)
      } finally {
        busy = false
      }
    },
  )
  app.get('/api/docs.json', (req, res) =>
    res.json({
      ...current.contract,
      servers: [
        {
          url: 'http://' + host + ':' + req.socket.localPort,
          description: 'Sandbox local · SQLite em memória',
        },
      ],
    }),
  )
  // O listener público deste processo expõe só HTTP. Nenhum socket ou rota aponta para a API persistente.
  app.use((req, res, next) => {
    if (!/^\/api\/(v1\/|health$|docs\/swagger-ui(?:-bundle\.js|\.css)$)/.test(req.path))
      return res.sendStatus(404)
    active++
    res.once('close', () => {
      active--
    })
    const target = current
    target.simulate(req, res, () => target.app(req, res, next))
  })
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large')
      return res.sendStatus(error.status)
    res.status(500).json({ error: 'Falha no ambiente temporário.' })
  })
  const listener = app.listen(port, host)
  await once(listener, 'listening')
  const timer = setTimeout(close, lifetime)
  function close() {
    if (closing) return
    closing = true
    clearTimeout(timer)
    listener.close(() => current.close())
    listener.closeAllConnections()
  }
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
  console.log('Sandbox por 60 minutos em http://' + host + ':' + listener.address().port + '/api/docs/')
}

if (require.main === module)
  start().catch((error) => {
    console.error(error.code === 'EADDRINUSE' ? 'Porta ocupada. Escolha outra SANDBOX_PORT.' : error.message)
    process.exitCode = 1
  })
