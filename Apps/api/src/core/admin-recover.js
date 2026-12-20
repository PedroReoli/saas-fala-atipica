const { join } = require('node:path')
const { openDatabase } = require('./db')
const { checkFiles } = require('./maintenance')
const { recoverAdmin } = require('./admin-auth')

async function main() {
  if (
    !['production', 'development'].includes(process.env.NODE_ENV) ||
    process.argv.length !== 3 ||
    process.argv[2] !== '--confirm'
  )
    throw Error('Confirmação necessária.')
  const filename =
    process.env.NODE_ENV === 'production'
      ? require('./runtime').databasePath()
      : join(__dirname, '../../.local/fala.sqlite')
  checkFiles(filename)
  const db = openDatabase(filename, { migrateSchema: process.env.NODE_ENV !== 'production' })
  try {
    await recoverAdmin(
      db,
      {
        email: process.env.FALA_ADMIN_EMAIL,
        password: process.env.FALA_ADMIN_PASSWORD,
        googleSub: process.env.FALA_ADMIN_GOOGLE_SUB,
      },
      process.env.FALA_ADMIN_TOTP_CODE,
    )
    console.log('Credenciais administrativas substituídas. Sessões revogadas.')
  } finally {
    db.close()
  }
}
main().catch(() => {
  console.error(
    'Recuperação recusada. Confira --confirm, ambiente, base, conta, nova chave e código do autenticador.',
  )
  process.exitCode = 1
})
