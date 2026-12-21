import { once } from 'node:events'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { join, resolve } from 'node:path'

export const origins = [5173, 5174, 5175, 8081, 8082].map((port) => 'https://127.0.0.1:' + port)

// A única base deste ensaio vive na memória do processo. Não abrir a .local do checkout.
export async function rehearsal(apiRoot, port = 18401) {
  if (process.env.NODE_ENV !== 'test') throw Error('A homologação sintética exige NODE_ENV=test.')
  const password = process.env.FALA_DEMO_PASSWORD
  const adminPassword = process.env.FALA_ADMIN_PASSWORD
  if (
    !password ||
    !adminPassword ||
    password === adminPassword ||
    [password, adminPassword].some((value) => value.trim().length < 16 || value.length > 256)
  ) {
    throw Error('Use duas senhas temporárias distintas de 16 a 256 caracteres.')
  }
  delete process.env.FALA_DEMO_PASSWORD
  delete process.env.FALA_ADMIN_PASSWORD
  delete process.env.FALA_GOOGLE_CLIENT_ID
  delete process.env.FALA_MFA_KEY
  delete process.env.FALA_ADMIN_JWT_SECRET
  delete process.env.FALA_ADMIN_TOTP_SECRET
  delete process.env.FALA_SYNTHETIC_REPORTS
  delete process.env.FALA_REQUIRE_LICENSE
  process.env.FALA_CORS_ORIGINS = origins.join(',')
  const require = createRequire(join(apiRoot, 'server.js'))
  const { createService } = require('./server.js')
  const { seed } = require('./src/seed')
  const { bootstrapAdmin } = require('./src/core/admin-auth')
  const db = require('./src/core/db').openDatabase(':memory:')
  let service
  const close = async () => {
    try {
      await service?.io.close()
    } finally {
      db.close()
    }
  }
  try {
    await seed(db, password)
    await bootstrapAdmin(db, { email: 'admin@example.invalid', password: adminPassword })
    service = createService(db)
    await once(service.server.listen(port, '127.0.0.1'), 'listening')
    return { close, address: service.server.address() }
  } catch (error) {
    await close()
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const instance = await rehearsal(resolve('api'))
    console.log('Homologação sintética em 127.0.0.1:18401. Encerrar apaga a base em memória.')
    let closing = false
    const stop = async () => {
      if (closing) return
      closing = true
      await instance.close()
    }
    process.once('SIGTERM', stop)
    process.once('SIGINT', stop)
  } catch {
    console.error(
      'Falha na inicialização. Confira a pasta, as dependências, NODE_ENV=test, as senhas e a porta 18401.',
    )
    process.exitCode = 1
  }
}
