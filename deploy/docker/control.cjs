const fs = require('node:fs')
const { backup, schedule, catalog } = require('./snapshots.cjs')
const { prepare, checkpoint, checkFresh } = require('./rehearsal.cjs')
const { randomBytes } = require('node:crypto')
const { join } = require('node:path')
const { Secret, TOTP } = require('../../Apps/api/node_modules/otpauth')
const { bootstrapAdmin } = require('../../Apps/api/src/core/admin-auth')
const { openDatabase } = require('../../Apps/api/src/core/db')
const runtime = require('../../Apps/api/src/core/runtime')
const maintenance = require('../../Apps/api/src/core/maintenance')

function configure(domain, root = '/') {
  if (
    !/^(localhost|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/.test(domain) ||
    domain.length > 235
  )
    throw Error('Domínio inválido.')
  Object.assign(process.env, {
    PORT: '18401',
    FALA_BACKUP_KEY_FILE: join(root, 'vault/private/backup.key'),
    FALA_DB_PATH: join(root, 'state/db/app.sqlite'),
    FALA_ADMIN_ORIGIN: 'https://admin.' + domain,
    FALA_CORS_ORIGINS: ['kids', 'familia', 'pro', 'instituicao']
      .map((name) => 'https://' + name + '.' + domain)
      .join(','),
  })
  return { keys: join(root, 'keys/private/runtime.json'), copies: join(root, 'copies/verified') }
}
function load(keys) {
  const stat = fs.lstatSync(keys)
  if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.getuid() || stat.mode & 0o077)
    throw Error('Proteja as chaves da instalação.')
  const data = JSON.parse(fs.readFileSync(keys, 'utf8'))
  for (const name of ['FALA_ADMIN_JWT_SECRET', 'FALA_ADMIN_TOTP_SECRET', 'FALA_MFA_KEY'])
    process.env[name] = data[name]
  runtime.settings()
}
async function init(keys, input) {
  const file = runtime.databasePath(true)
  if (fs.existsSync(file) || fs.existsSync(keys)) throw Error('Instalação existente. Inicialização recusada.')
  const secret = new Secret({ size: 20 }).base32
  const { email, password, code } = await input(secret)
  if (new TOTP({ secret }).validate({ token: code, window: 0 }) !== 0)
    throw Error('Código incorreto. Recomece a configuração.')
  const data = {
    FALA_ADMIN_TOTP_SECRET: secret,
    FALA_ADMIN_JWT_SECRET: randomBytes(32).toString('base64url'),
    FALA_MFA_KEY: randomBytes(32).toString('base64url'),
  }
  fs.writeFileSync(keys, JSON.stringify(data), { mode: 0o600, flag: 'wx' })
  let created = false
  let madeKey = false
  try {
    fs.writeFileSync(process.env.FALA_BACKUP_KEY_FILE, randomBytes(32), { mode: 0o600, flag: 'wx' })
    madeKey = true
    load(keys)
    fs.closeSync(fs.openSync(file, 'wx', 0o600))
    created = true
    const db = openDatabase(file)
    try {
      await bootstrapAdmin(db, { email, password })
      runtime.checkAdmin(db)
    } finally {
      db.close()
    }
  } catch (error) {
    if (created) fs.unlinkSync(file)
    if (madeKey) fs.unlinkSync(process.env.FALA_BACKUP_KEY_FILE)
    fs.unlinkSync(keys)
    throw error
  }
}
async function prompt(secret) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error('Use um terminal interativo privado.')
  const { createInterface } = require('node:readline/promises')
  const { Writable } = require('node:stream')
  const output = new Writable({
    write(chunk, encoding, done) {
      done()
    },
  })
  const rl = createInterface({ input: process.stdin, output, terminal: true })
  async function ask(label) {
    process.stdout.write(label)
    const answer = await rl.question('')
    process.stdout.write('\n')
    return answer
  }
  try {
    console.log('As respostas ficam ocultas.')
    const email = await ask('E-mail do administrador: ')
    const password = await ask('Senha (12 a 256 caracteres): ')
    if (password !== (await ask('Confirme a senha: '))) throw Error('As senhas divergem.')
    console.log('Guarde no autenticador (TOTP, SHA1, 6 dígitos, 30 segundos):', secret)
    const code = await ask('Código atual: ')
    return { email, password, code }
  } finally {
    rl.close()
  }
}
async function main(action) {
  process.umask(0o077)
  const { keys, copies } = configure(process.env.DOMAIN)
  if (action === 'health') {
    const response = await fetch('http://127.0.0.1:18401/api/health', {
      headers: { 'X-Forwarded-Proto': 'https', 'X-Forwarded-For': '127.0.0.1' },
      signal: AbortSignal.timeout(3000),
    })
    if (!response.ok || (await response.json()).status !== 'online') throw Error('API indisponível.')
    return
  }
  if (action === 'init') {
    await init(keys, prompt)
    return console.log('Administrador e banco criados.')
  }
  if (action === 'schedule') return schedule(copies)
  if (action === 'fresh') {
    const last = catalog(join(copies, 'daily'))[0]
    checkFresh(last, '/signals/state')
    return
  }
  load(keys)
  if (action === 'serve') return require('../../Apps/api/server').start()
  if (['backup', 'verify', 'restore-copy'].includes(action))
    return console.log('Cópia verificada', await backup(copies, action))
  if (action === 'verify-upgrade' || action === 'restore-upgrade')
    return console.log('Ponto de recuperação verificado', await checkpoint(copies, action === 'restore-upgrade'))
  if (action === 'migrate-confirmed') {
    const file = await backup(copies)
    console.log('Cópia anterior à migração', file)
    const proof = await prepare(copies, file)
    const db = openDatabase(runtime.databasePath())
    try {
      runtime.checkAdmin(db)
    } finally {
      db.close()
    }
    if (maintenance.status(runtime.databasePath()).version !== proof.targetVersion)
      throw Error('Versão diferente do ensaio. Mantenha o serviço parado.')
  } else if (action !== 'status') throw Error('Operação desconhecida.')
  console.log('Versão do banco', maintenance.status(runtime.databasePath()).version)
}
if (require.main === module)
  main(process.argv[2]).catch((error) => {
    console.error('Operação interrompida.', error.message)
    process.exitCode = 1
  })
module.exports = { configure, init, load, backup }
