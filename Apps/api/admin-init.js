const { join } = require('node:path')
const { openDatabase } = require('./src/core/db')
const { checkFiles } = require('./src/core/maintenance')
const { bootstrapAdmin } = require('./src/core/admin-auth')

async function initialize() {
  if (process.env.NODE_ENV !== 'development') throw Error('Somente desenvolvimento local.')
  const filename = join(__dirname, '.local/fala.sqlite')
  checkFiles(filename)
  const db = openDatabase(filename)
  try {
    await bootstrapAdmin(db, {
      email: process.env.FALA_ADMIN_EMAIL,
      password: process.env.FALA_ADMIN_PASSWORD,
      googleSub: process.env.FALA_ADMIN_GOOGLE_SUB,
    })
    console.log('Administrador local criado.')
  } finally {
    db.close()
  }
}
initialize().catch(() => {
  console.error('Confira o ambiente, a base local, a configuração e se já existe um administrador.')
  process.exitCode = 1
})
