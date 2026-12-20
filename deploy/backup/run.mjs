// Processo único, iniciado pelo timer Linux. O volume remoto recebe apenas dados cifrados.
import { basename, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  closeSync,
  constants,
  copyFileSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { readKey, recover, seal } from '../../scripts/ops/vault.mjs'
import maintenance from '../../Apps/api/src/core/maintenance.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const env = process.env
const hour = 3600000
let phase = 'configuration'
function ensure(value) {
  if (!value) throw Error('Operação de backup interrompida.')
}
function inside(parent, child) {
  const suffix = relative(parent, child)
  return suffix !== '..' && !suffix.startsWith('..' + sep) && !isAbsolute(suffix)
}
function absolute(path) {
  ensure(path && isAbsolute(path) && path === realpathSync(path) && !inside(root, path))
  return path
}
function privateDir(path) {
  const dir = absolute(path)
  const stat = lstatSync(dir)
  ensure(stat.isDirectory() && !(stat.mode & 0o077) && stat.uid === process.getuid())
  return dir
}
function integer(value, min, max) {
  ensure(/^[0-9]+$/.test(value) && Number(value) >= min && Number(value) <= max)
  return Number(value)
}
function sync(path) {
  const fd = openSync(path, 'r')
  try {
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}
function mount(remote, local, source) {
  phase = 'mount'
  privateDir(remote)
  const path = absolute(env.FALA_BACKUP_MOUNT)
  ensure(path !== '/' && remote !== path && inside(path, remote))
  const device = lstatSync(path).dev
  ensure(
    device === lstatSync(remote).dev && device !== lstatSync(local).dev && device !== lstatSync(source).dev,
  )
  ensure(
    readFileSync('/proc/self/mountinfo', 'utf8')
      .split('\n')
      .some((line) => {
        const encoded = line.split(' ')[4] ?? ''
        return encoded.replace(/\\([0-7]{3})/g, (_, n) => String.fromCharCode(parseInt(n, 8))) === path
      }),
  )
}
function validName(name) {
  if (typeof name !== 'string' || !name.endsWith('.enc')) return false
  try {
    maintenance.parseBackupName(name.slice(0, -4))
    return true
  } catch {
    return false
  }
}
function copyEncrypted(source, remote) {
  // O arquivo só aparece com seu nome definitivo após terminar a transferência.
  const tmp = mkdtempSync(join(remote, '.upload-'))
  const file = join(tmp, basename(source))
  const target = join(remote, basename(source))
  try {
    copyFileSync(source, file, constants.COPYFILE_EXCL)
    sync(file)
    linkSync(file, target)
    unlinkSync(file)
    sync(remote)
    return target
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
async function prune(dir, local, key, current, cutoff) {
  if (!cutoff) return 0
  const files = readdirSync(dir)
    .filter(validName)
    .filter((name) => name !== current)
    .map((name) => {
      const path = join(dir, name)
      maintenance.checkFiles(path, { standalone: true })
      return { path, stamp: lstatSync(path).mtimeMs }
    })
    .sort((a, b) => b.stamp - a.stamp)
  const expired = files.slice(1).filter((item) => item.stamp < cutoff)
  if (!expired.length) return 0
  // Preservar a nova cópia e a anterior recuperável, mesmo se já venceu o prazo.
  await recover(files[0].path, local, key, true)
  for (const item of expired) {
    await recover(item.path, local, key, true)
    unlinkSync(item.path)
  }
  sync(dir)
  return expired.length
}
async function main() {
  process.umask(0o077)
  const command = process.argv[2]
  ensure(
    process.platform === 'linux' && process.argv.length <= 3 && ['run', 'check', 'verify'].includes(command),
  )
  const source = absolute(env.FALA_DB_PATH)
  maintenance.checkFiles(source)
  const local = privateDir(env.FALA_BACKUP_DIR)
  const remote = env.FALA_BACKUP_REMOTE_DIR
  ensure(remote && isAbsolute(remote))
  const keyPath = absolute(env.FALA_BACKUP_KEY_FILE)
  for (const path of [source, keyPath]) ensure(!inside(local, path) && !inside(remote, path))
  ensure(!inside(local, remote) && !inside(remote, local))
  const days = env.FALA_BACKUP_KEEP_DAYS === undefined ? null : integer(env.FALA_BACKUP_KEEP_DAYS, 1, 3650)
  const maxHours = integer(env.FALA_BACKUP_MAX_HOURS ?? '26', 1, 8760)
  const receipt = join(local, 'last-success.json')
  const lock = join(local, '.backup-lock')
  if (command !== 'run') {
    mount(remote, local, source)
    phase = 'freshness'
    maintenance.checkFiles(receipt, { standalone: true })
    const { timestamp, name } = JSON.parse(readFileSync(receipt, 'utf8'))
    const age = Date.now() - timestamp
    ensure(validName(name) && Number.isSafeInteger(timestamp) && age >= 0 && age <= maxHours * hour)
    for (const dir of [local, remote]) maintenance.checkFiles(join(dir, name), { standalone: true })
    if (command === 'verify') {
      phase = 'restore'
      const key = readKey()
      try {
        await recover(join(remote, name), local, key, true)
      } finally {
        key.fill(0)
      }
    }
    return { ageMinutes: Math.ceil(age / 60000) }
  }
  phase = 'lock'
  mkdirSync(lock, { mode: 0o700 })
  let key
  try {
    phase = 'key'
    key = readKey()
    phase = 'snapshot'
    const timestamp = Date.now()
    const { filename, version } = await seal(source, local, key)
    sync(filename)
    sync(local)
    mount(remote, local, source)
    phase = 'transfer'
    const destination = copyEncrypted(filename, remote)
    phase = 'restore'
    await recover(destination, local, key, true)
    const name = basename(filename)
    const cutoff = days ? timestamp - days * 24 * hour : null
    phase = 'retention'
    const removedRemote = await prune(remote, local, key, name, cutoff)
    const removedLocal = await prune(local, local, key, name, cutoff)
    phase = 'receipt'
    const tmp = join(lock, 'receipt')
    writeFileSync(tmp, JSON.stringify({ timestamp, name }) + '\n', { flag: 'wx', mode: 0o600 })
    sync(tmp)
    renameSync(tmp, receipt)
    sync(local)
    return { version, removedRemote, removedLocal, durationMs: Date.now() - timestamp }
  } finally {
    key?.fill(0)
    rmSync(join(lock, 'receipt'), { force: true })
    rmdirSync(lock)
  }
}
try {
  const result = await main()
  console.log(JSON.stringify({ event: 'backup.ok', phase, at: new Date().toISOString(), ...result }))
} catch {
  console.error(JSON.stringify({ event: 'backup.alert', phase, at: new Date().toISOString() }))
  process.exitCode = 1
}
