const { once } = require('node:events')
const { openDatabase } = require('../src/core/db')
const { createService } = require('../server')
const { seed } = require('../src/seed')
const { bootstrapAdmin } = require('../src/core/admin-auth')
const { populate } = require('./lab')

async function demo() {
  if (!['development', 'test'].includes(process.env.NODE_ENV)) throw Error('Ambiente indisponível.')
  const password = process.env.FALA_DEMO_PASSWORD
  for (const key of Object.keys(process.env)) if (key.startsWith('FALA_')) delete process.env[key]
  const port = Number(process.env.PORT)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Porta inválida.')
  const db = openDatabase(':memory:')
  db.exec('PRAGMA temp_store=MEMORY')
  await seed(db, password)
  await bootstrapAdmin(db, { email: 'admin@example.invalid', password })
  populate(db, { patients: 100, days: 0 })
  db.exec(`INSERT INTO org_groups(org_id,id,name,kind) VALUES('escola-1','sala-demo','Turma do Sol','class');
 INSERT INTO org_units VALUES('escola-1','sede','Sede',12,1);
 INSERT INTO org_members(org_id,user_id,role) VALUES('escola-1','pro-1','pro');
 INSERT INTO unit_staff VALUES('escola-1','sede','pro-1');
 INSERT INTO org_resources(org_id,id,unit_id,name,kind,capacity) VALUES('escola-1','sala','sede','Sala azul','room',4)`)
  const { server, io, contract } = createService(db)
  contract.info.title = 'FalaAtípica · Demonstração descartável'
  contract.info.description = 'Use somente perfis e dados de teste.'
  await once(server.listen(port, '127.0.0.1'), 'listening')
  console.log('Demonstração em memória · http://127.0.0.1:' + server.address().port + '/api/docs/')
  const expiry = setTimeout(stop, 3600000)
  let closed = false
  function stop() {
    if (closed) return
    closed = true
    clearTimeout(expiry)
    io.close(() => db.close())
    server.closeAllConnections()
  }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
}
demo().catch(() => {
  console.error('Não foi possível iniciar a demonstração local.')
  process.exitCode = 1
})
