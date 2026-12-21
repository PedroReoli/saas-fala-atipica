const { join } = require('node:path')
const { openDatabase } = require('./db')
const { checkFiles } = require('./maintenance')
const { recoverAdmin, enrollCustody, requestRecovery } = require('./admin-auth')

async function main() {
  if (
    !['production', 'development'].includes(process.env.NODE_ENV) ||
    process.argv.length !== 3 ||
    !['--confirm','--enroll-custody','--request'].includes(process.argv[2])
  )
    throw Error('Confirmação necessária.')
  const filename =
    process.env.NODE_ENV === 'production'
      ? require('./runtime').databasePath()
      : join(__dirname, '../../.local/fala.sqlite')
  checkFiles(filename)
  const db = openDatabase(filename, { migrateSchema: process.env.NODE_ENV !== 'production' })
  try {
    const input = {
      email: process.env.FALA_ADMIN_EMAIL,
      password: process.env.FALA_ADMIN_PASSWORD,
      googleSub: process.env.FALA_ADMIN_GOOGLE_SUB,
    }
    const otp = process.env.FALA_ADMIN_TOTP_CODE
    if (process.argv[2] === '--enroll-custody') {
      await enrollCustody(db, input, otp, {
        first: process.env.FALA_CUSTODY_PUBLIC_A,
        second: process.env.FALA_CUSTODY_PUBLIC_B,
      })
      return console.log('Custódia dupla ativada.')
    }
    if (process.argv[2] === '--request') {
      process.stdout.write(await requestRecovery(db, input))
      return
    }
    await recoverAdmin(db, input, otp, {
      first: process.env.FALA_CUSTODY_SIGNATURE_A,
      second: process.env.FALA_CUSTODY_SIGNATURE_B,
    })
    console.log('Credenciais administrativas substituídas. Sessões revogadas.')
  } finally {
    db.close()
  }
}
main().catch(() => {
  console.error(
    'Recuperação recusada. Confira a operação, o ambiente, a conta, o autenticador e as autorizações de custódia.',
  )
  process.exitCode = 1
})
