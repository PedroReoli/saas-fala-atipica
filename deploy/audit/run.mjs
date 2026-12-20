import { createHmac } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import {
  closeSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import maintenance from '../../Apps/api/src/core/maintenance.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
let phase = 'configuration'
function ensure(ok) {
  if (!ok) throw Error('Auditoria interrompida.')
}
function outside(dir, path) {
  const rel = relative(dir, path)
  return rel === '..' || rel.startsWith('..' + sep)
}
function pathFor(value, directory = false) {
  ensure(value && isAbsolute(value) && realpathSync(value) === value && outside(root, value))
  const stat = lstatSync(value)
  ensure(directory ? stat.isDirectory() : stat.isFile() && stat.nlink === 1)
  return value
}
function restricted(path) {
  const stat = lstatSync(path)
  ensure(!(stat.mode & 0o077) && stat.uid === process.getuid())
  return path
}
function config() {
  ensure(
    process.platform === 'linux' && process.argv.length === 3 && ['run', 'check'].includes(process.argv[2]),
  )
  const e = process.env
  const db = pathFor(e.FALA_DB_PATH)
  maintenance.checkFiles(db)
  const local = restricted(pathFor(e.FALA_AUDIT_STATE_DIR, true))
  const key = restricted(pathFor(e.FALA_AUDIT_KEY_FILE))
  ensure(lstatSync(key).size === 32 && outside(local, key) && outside(local, db))
  phase = 'mount'
  const mount = pathFor(e.FALA_AUDIT_MOUNT, true)
  const remote = restricted(pathFor(e.FALA_AUDIT_REMOTE_DIR, true))
  ensure(mount !== '/' && remote !== mount && !outside(mount, remote))
  for (const path of [db, local, key])
    ensure(outside(mount, path) && lstatSync(path).dev !== lstatSync(remote).dev)
  ensure(lstatSync(mount).dev === lstatSync(remote).dev)
  ensure(
    readFileSync('/proc/self/mountinfo', 'utf8')
      .split('\n')
      .some(
        (line) =>
          line.split(' ')[4]?.replace(/\\([0-7]{3})/g, (_, n) => String.fromCharCode(parseInt(n, 8))) ===
          mount,
      ),
  )
  return { db, local, key: readFileSync(key), remote }
}
function sync(path) {
  const fd = openSync(path, 'r')
  try {
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}
function publish(dir, name, content, replace = false) {
  const tmp = mkdtempSync(join(dir, '.writing-'))
  const file = join(tmp, 'tmp')
  try {
    writeFileSync(file, content, { flag: 'wx', mode: 0o600 })
    sync(file)
    if (replace) renameSync(file, join(dir, name))
    else linkSync(file, join(dir, name))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  sync(dir)
}
function readFile(path, max) {
  const stat = lstatSync(path)
  ensure(stat.isFile() && stat.nlink === 1 && stat.size <= max)
  return readFileSync(path, 'utf8')
}
const batchSize = 512
const pattern = /^events-([0-9]{16})-([0-9]{16})\.jsonl$/
function id(n) {
  return String(n).padStart(16, '0')
}
function processAudit(db, { local, remote, key }) {
  const hmac = (scope, value) =>
    createHmac('sha256', key)
      .update(JSON.stringify([scope, value]))
      .digest('hex')
  phase = 'cursor'
  const cursor = join(local, 'cursor.json')
  const saved = lstatSync(cursor, { throwIfNoEntry: false }) ? readFile(cursor, 1024) : null
  const acknowledged = saved === null ? 0 : JSON.parse(saved).last
  ensure(Number.isSafeInteger(acknowledged) && acknowledged >= 0)
  const files = readdirSync(remote).sort()
  const entries = db
    .prepare(
      'SELECT id,actor_id,admin_id,action,created_at,request_id,resource_id,target_id FROM audit ORDER BY id',
    )
    .iterate()
  let last = 0,
    previous = hmac('start', 1),
    written = 0
  function receipt() {
    return JSON.stringify({ version: 1, last, digest: previous }) + '\n'
  }
  function encode(row) {
    ensure(Number.isSafeInteger(row.id) && row.id > last)
    ensure(
      /^[\w.:-]{1,160}$/.test(row.action) &&
        /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d{3})?Z?$/.test(row.created_at),
    )
    const actor = row.admin_id ? 'admin' : row.actor_id ? 'product' : null
    const data = {
      id: row.id,
      at: row.created_at,
      action: row.action,
      actor,
      subject: actor ? hmac(actor, row.admin_id ?? row.actor_id) : null,
      request: /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(row.request_id) ? row.request_id : null,
    }
    // O elo autentica também os campos suprimidos, sem exportá-los.
    previous = hmac('event', [previous, row])
    last = row.id
    return JSON.stringify({ ...data, digest: previous }) + '\n'
  }
  ensure(!saved || acknowledged > 0)
  let matched = !saved
  phase = 'history'
  // Uma restauração pode preservar a última linha e perder eventos anteriores.
  // Reconferir todo o prefixo, gravando somente a cauda nova.
  for (const name of files) {
    const match = pattern.exec(name)
    ensure(match)
    const start = Number(match[1]),
      end = Number(match[2])
    ensure(start > last && end >= start)
    let expected = ''
    for (let n = 0; last < end; n++) {
      const row = entries.next().value
      ensure(row && n < batchSize && (n > 0 || row.id === start))
      expected += encode(row)
    }
    ensure(last === end && readFile(join(remote, name), 512 * 1024) === expected)
    if (last === acknowledged) {
      ensure(saved === receipt())
      matched = true
    }
  }
  ensure(matched)
  if (process.argv[2] === 'check') {
    phase = 'pending'
    ensure(last === acknowledged && entries.next().done)
    return { last, written }
  }
  // Laço retomável se a publicação anterior terminou antes de atualizar o cursor.
  if (last > acknowledged) publish(local, 'cursor.json', receipt(), true)
  let exhausted = false
  while (!exhausted) {
    const first = entries.next().value
    if (!first) break
    phase = 'export'
    let data = encode(first)
    written++
    for (let n = 1; n < batchSize; n++) {
      const item = entries.next()
      if (item.done) {
        exhausted = true
        break
      }
      data += encode(item.value)
      written++
    }
    const name = 'events-' + id(first.id) + '-' + id(last) + '.jsonl'
    publish(remote, name, data)
    ensure(readFile(join(remote, name), 512 * 1024) === data)
    publish(local, 'cursor.json', receipt(), true)
  }
  return { last, written }
}
function main() {
  process.umask(0o077)
  const options = config()
  const lock = join(options.local, '.audit-lock')
  phase = 'lock'
  mkdirSync(lock, { mode: 0o700 })
  try {
    phase = 'source'
    const db = new DatabaseSync(options.db, { readOnly: true })
    try {
      db.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON; PRAGMA busy_timeout=3000; BEGIN')
      return processAudit(db, options)
    } finally {
      db.close()
    }
  } finally {
    options.key.fill(0)
    rmdirSync(lock)
  }
}
try {
  const result = main()
  console.log(JSON.stringify({ event: 'audit.ok', at: new Date().toISOString(), ...result }))
} catch {
  console.error(JSON.stringify({ event: 'audit.alert', phase, at: new Date().toISOString() }))
  process.exitCode = 1
}
