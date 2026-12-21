const fs = require('node:fs')
const { isAbsolute, dirname, resolve, relative, sep } = require('node:path')
const { createHash } = require('node:crypto')
const { checkFiles } = require('./maintenance')

function databasePath(create = false) {
  const file = process.env.FALA_DB_PATH
  if (!file || !isAbsolute(file) || file !== resolve(file) || !file.endsWith('.sqlite'))
    throw Error('FALA_DB_PATH exige caminho absoluto .sqlite.')
  const parent = dirname(file)
  const dir = fs.statSync(parent)
  const outside = relative(resolve(__dirname, '../..'), parent)
  if (
    fs.realpathSync(parent) !== parent ||
    !(outside === '..' || outside.startsWith('..' + sep)) ||
    !dir.isDirectory() ||
    dir.uid !== process.getuid() ||
    dir.mode & 0o077
  )
    throw Error('Exige diretório privado externo do usuário do serviço.')
  checkFiles(file, { allowMissing: create, standalone: create })
  if (!create) {
    const stat = fs.statSync(file)
    if (stat.uid !== process.getuid() || stat.mode & 0o077 || !stat.size)
      throw Error('Banco sem conteúdo ou permissões inseguras.')
  }
  return file
}
function settings() {
  require('./workforce-mfa').key()
  const e = process.env
  if (
    !/^[A-Z2-7]{32}$/.test(e.FALA_ADMIN_TOTP_SECRET || '') ||
    !/^[\w-]{43}$/.test(e.FALA_ADMIN_JWT_SECRET || '') ||
    Buffer.from(e.FALA_ADMIN_JWT_SECRET, 'base64url').toString('base64url') !== e.FALA_ADMIN_JWT_SECRET ||
    e.FALA_DEMO_PASSWORD ||
    e.FALA_SYNTHETIC_REPORTS ||
    e.FALA_ADMIN_PASSWORD
  )
    throw Error('Verifique os segredos do serviço e remova os dados de inicialização e teste.')
  const origins = (e.FALA_CORS_ORIGINS || '').split(',').map((x) => x.trim())
  const admin = e.FALA_ADMIN_ORIGIN
  for (const origin of [...origins, admin]) {
    if (!origin?.startsWith('https://') || origin.includes('*') || new URL(origin).origin !== origin)
      throw Error('Exige origens HTTPS exatas.')
  }
  if (origins.includes(admin)) throw Error('A origem administrativa deve ser exclusiva.')
  return { origins, admin }
}
function checkAdmin(db) {
  const account = db.prepare('SELECT totp_digest FROM admin_accounts').get()
  if (account?.totp_digest !== createHash('sha256').update(process.env.FALA_ADMIN_TOTP_SECRET).digest('hex'))
    throw Error('Administrador MFA ausente ou divergente.')
}
module.exports = { databasePath, settings, checkAdmin }
if (require.main === module) {
  process.umask(0o077)
  const [action, confirm, ...extra] = process.argv.slice(2)
  if (
    process.env.NODE_ENV !== 'production' ||
    !['init', 'migrate'].includes(action) ||
    confirm !== '--confirm' ||
    extra.length
  )
    throw Error('Use init ou migrate com --confirm em produção.')
  const file = databasePath(action === 'init')
  if (action === 'init') fs.closeSync(fs.openSync(file, 'wx', 0o600))
  else require('./maintenance').status(file)
  const db = require('./db').openDatabase(file)
  db.close()
  console.log('Banco verificado. Versão', require('./maintenance').status(file).version)
}
