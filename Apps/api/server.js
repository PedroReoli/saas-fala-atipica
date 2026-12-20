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
const modules = [require('./src/access'), require('./src/activity'), require('./src/clinical'), require('./src/institution'), require('./src/collective')]

function createService(db, origins = []) {
  const app = express()
  const server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, app)
  const allowed = [
    ...new Set([
      ...origins,
      ...[5173, 5174, 8081, 8082].flatMap((port) =>
        ['127.0.0.1', 'localhost'].map((host) => 'http://' + host + ':' + port),
      ),
    ]),
  ]
  const { io, publish } = connect(server, db, allowed)
  app.disable('x-powered-by')
  app.use(
    helmet({
      strictTransportSecurity: false,
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    }),
  )
  app.use((req, res, next) => {
    req.id = randomUUID()
    res.set({ 'X-Request-Id': req.id, 'Cache-Control': 'no-store' })
    const origin = req.get('origin')
    const localOrigin = 'http://127.0.0.1:' + req.socket.localPort
    if (origin && origin !== localOrigin && !allowed.includes(origin))
      fail(403, 'ORIGIN', 'Origem não autorizada.')
    next()
  })
  app.use(require('./src/middleware/loggerMiddleware'))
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
  app.use('/api/v1/login', limit(30))
  app.use(express.json({ limit: '32kb', inflate: false }))
  app.get('/api/health', (req, res) => {
    db.prepare('SELECT 1 FROM schema_migrations LIMIT 1').get()
    res.json({ status: 'online', timestamp: new Date().toISOString(), uptime: process.uptime() })
  })
  const { contract, routes } = mount(app, db, publish, modules)
  app.get('/api/docs.json', (req, res) => res.json(contract))
  app.use(
    '/api/docs',
    swagger.serve,
    swagger.setup(contract, { swaggerOptions: { persistAuthorization: false, validatorUrl: null } }),
  )
  app.use(() => fail(404, 'NOT_FOUND', 'Rota indisponível.'))
  app.use(handleError)
  return { app, server, io, contract, routes }
}

if (require.main === module) {
  require('dotenv').config({ quiet: true })
  if (!['development', 'test'].includes(process.env.NODE_ENV))
    throw Error('API local. Use o menu de desenvolvimento.')
  const port = Number(process.env.PORT || 3001)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT inválida.')
  const file = join(__dirname, '.local', 'fala.sqlite')
  if (!existsSync(file)) throw Error('Inicialize a base local pelo menu 05.')
  const db = openDatabase(file)
  const { server, io } = createService(db)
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
module.exports = { createService }
