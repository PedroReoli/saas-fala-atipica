const express = require('express')
const http = require('node:http')
const { randomUUID } = require('node:crypto')
const { join } = require('node:path')
const { existsSync } = require('node:fs')
const cors = require('cors')
const helmet = require('helmet')
const { rateLimit } = require('express-rate-limit')
const swagger = require('swagger-ui-express')
const { mount, fail, handleError } = require('./src/core/http')
const { connect } = require('./src/core/events')
const { openDatabase } = require('./src/core/db')
const modules = [
  require('./src/admin/admin'),
  require('./src/commerce/pro-licenses').routes,
  require('./src/admin/operations'),
  require('./src/identity/devices').routes,
  require('./src/admin/governance'),
  require('./src/admin/command').routes,
  require('./src/privacy/permissions'),
  require('./src/privacy/privacy'),
  require('./src/privacy/privacy-audit'),
  require('./src/privacy/privacy-record'),
  require('./src/commerce/sponsorship'),
  require('./src/admin/support'),
  require('./src/admin/beta'),
  require('./src/commerce/commercial'),
  require('./src/identity/access'),
  require('./src/care/activity'),
  require('./src/care/care-plan'),
  require('./src/care/observations'),
  require('./src/care/studio'),
  require('./src/care/practice'),
  require('./src/care/home'),
  require('./src/care/followup'),
  require('./src/identity/settings-pin'),
  require('./src/care/family'),
  require('./src/care/clinical'),
  require('./src/care/team-chat'),
  require('./src/institution/institution'),
  require('./src/institution/units'),
  require('./src/institution/facilities'),
  require('./src/institution/planning'),
  require('./src/institution/collective'),
]

function configuredOrigins() {
  const value = process.env.FALA_CORS_ORIGINS?.trim()
  if (!value) return []
  return value.split(',').map((item) => {
    const origin = item.trim()
    if (!/^https:\/\/[^/?#@*\\\s]+$/i.test(origin) || new URL(origin).origin !== origin)
      throw Error('Use origens HTTPS exatas em FALA_CORS_ORIGINS.')
    return origin
  })
}

function createService(db, origins = [], runtime = null) {
  if (!['0', '1', undefined].includes(process.env.FALA_REQUIRE_LICENSE))
    throw Error('FALA_REQUIRE_LICENSE aceita apenas 0 ou 1.')
  const app = express()
  app.locals.metrics = require('./src/core/metrics').metrics()
  const server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, app)
  if (runtime) {
    app.set('trust proxy', '127.0.0.1')
    app.enable('case sensitive routing')
    require('./src/core/runtime').checkAdmin(db)
  }
  const allowed = runtime
    ? [...runtime.origins, runtime.admin]
    : [
        ...new Set([
          ...origins,
          ...configuredOrigins(),
          ...[5173, 5174, 5175, 8081, 8082].flatMap((port) =>
            ['127.0.0.1', 'localhost'].map((host) => 'http://' + host + ':' + port),
          ),
        ]),
      ]
  let publish
  app.disable('x-powered-by')
  app.use(
    helmet({
      strictTransportSecurity: runtime ? { maxAge: 31536000, includeSubDomains: false } : false,
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    }),
  )
  app.use(require('./src/middleware/loggerMiddleware'))
  app.use((req, res, next) => {
    req.id = randomUUID()
    res.set({ 'X-Request-Id': req.id, 'Cache-Control': 'no-store' })
    const origin = req.get('origin')
    if (runtime) {
      if (!req.secure || !require('node:net').isIP(req.headers['x-forwarded-for'] || ''))
        fail(403, 'PROXY', 'Proxy HTTPS obrigatório.')
      const admin = req.path.startsWith('/api/v1/admin/')
      if (admin ? origin !== runtime.admin : origin && !runtime.origins.includes(origin))
        fail(403, 'ORIGIN', 'Origem não autorizada.')
      return next()
    }
    const localOrigin = 'http://127.0.0.1:' + req.socket.localPort
    if (origin && origin !== localOrigin && !allowed.includes(origin))
      fail(403, 'ORIGIN', 'Origem não autorizada.')
    next()
  })
  app.use(
    cors({
      origin: allowed,
      allowedHeaders: ['Authorization', 'Content-Type'],
      exposedHeaders: ['X-Request-Id'],
    }),
  )
  const limit = (amount) =>
    rateLimit({
      windowMs: 60000,
      limit: amount,
      standardHeaders: true,
      legacyHeaders: false,
      handler: () => fail(429, 'LIMIT', 'Aguarde um minuto antes de repetir.'),
    })
  app.use('/api/v1', limit(180))
  app.use(['/api/v1/login', '/api/v1/admin/login', '/api/v1/admin/google'], limit(30))
  if (runtime) {
    const { authenticate } = require('./src/core/identity')
    const byAccount = rateLimit({
      windowMs: 60000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => req.accountLimitId,
      handler: () => fail(429, 'LIMIT', 'Aguarde um minuto antes de repetir.'),
    })
    app.use('/api/v1', (req, res, next) => {
      const token = /^Bearer ([\w-]{43})$/.exec(req.get('authorization'))?.[1]
      const user = token && authenticate(db, token)
      if (!user) return next()
      req.accountLimitId = user.id
      return byAccount(req, res, next)
    })
  }
  app.use(express.json({ limit: '32kb', inflate: false }))
  app.get('/api/health', (req, res) => {
    db.prepare('SELECT 1 FROM schema_migrations LIMIT 1').get()
    res.json({ status: 'online', timestamp: new Date().toISOString(), uptime: process.uptime() })
  })
  const { contract, routes } = mount(app, db, (...args) => publish(...args), modules)
  const sockets = connect(server, db, runtime?.origins ?? allowed, Boolean(runtime))
  publish = sockets.publish
  const { io } = sockets
  if (!runtime) {
    app.get('/api/docs.json', (req, res) => res.json(contract))
    app.use(
      '/api/docs',
      swagger.serve,
      swagger.setup(contract, { swaggerOptions: { persistAuthorization: false, validatorUrl: null } }),
    )
  }
  app.use(() => fail(404, 'NOT_FOUND', 'Rota indisponível.'))
  app.use(handleError)
  return { app, server, io, contract, routes }
}

function start() {
  const production = process.env.NODE_ENV === 'production'
  if (!production) require('dotenv').config({ quiet: true })
  if (!production && !['development', 'test'].includes(process.env.NODE_ENV))
    throw Error('Ambiente inválido.')
  if (production) process.umask(0o077)
  const runtime = production ? require('./src/core/runtime').settings() : null
  const port = Number(process.env.PORT || 3001)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT inválida.')
  const file = production
    ? require('./src/core/runtime').databasePath()
    : join(__dirname, '.local', 'fala.sqlite')
  if (!existsSync(file)) throw Error('Inicialize a base local pelo menu 05.')
  const db = openDatabase(file, { migrateSchema: !production })
  const { server, io } = createService(db, [], runtime)
  server.listen(port, '127.0.0.1', () => console.log('API local em http://127.0.0.1:' + port + '/api/health'))
  let closing = false
  function close() {
    if (closing) return
    closing = true
    io.close(() => db.close())
  }
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
}
if (require.main === module) start()
module.exports = { createService, start }
