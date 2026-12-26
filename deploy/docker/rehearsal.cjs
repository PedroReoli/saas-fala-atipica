const fs = require('node:fs')
const { basename, dirname, join } = require('node:path')
const { randomUUID } = require('node:crypto')
const { openDatabase } = require('../../Apps/api/src/core/db')
const runtime = require('../../Apps/api/src/core/runtime')
const { checkFiles, parseBackupName, status } = require('../../Apps/api/src/core/maintenance')

const interval = 6 * 3600000

function save(file, value) {
  const temp = file + '.' + randomUUID()
  fs.writeFileSync(temp, JSON.stringify(value), { flag: 'wx', mode: 0o600 })
  try {
    fs.renameSync(temp, file)
  } finally {
    fs.rmSync(temp, { force: true })
  }
}

function read(file) {
  checkFiles(file, { standalone: true })
  if (fs.statSync(file).size > 2048) throw Error('Registro de ensaio inválido.')
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

// Exercita restauração e migrações em uma pasta privada, sem trocar a base da API.
async function rehearse(source, verifyAdmin = false) {
  const { recover, readKey } = await import('../../scripts/ops/vault.mjs')
  const work = fs.mkdtempSync(join(dirname(source), '.drill-'))
  try {
    const restored = await recover(source, work, readKey())
    const db = openDatabase(restored.filename)
    try {
      if (verifyAdmin) runtime.checkAdmin(db)
      for (const table of ['auth_sessions', 'admin_sessions']) {
        if (db.prepare('SELECT 1 FROM ' + table + ' LIMIT 1').get())
          throw Error('A restauração manteve sessões abertas.')
      }
    } finally {
      db.close()
    }
    const migrated = status(restored.filename)
    return { sourceVersion: restored.version, targetVersion: migrated.version }
  } finally {
    fs.rmSync(work, { recursive: true, force: true })
  }
}

function recent(proof, latest, now, grace = 0) {
  return latest && proof?.name === basename(latest.path) && proof.modified === latest.time &&
    Number.isFinite(proof.checked) && proof.checked <= now && now - proof.checked < interval + grace
}

async function periodic(latest, dir, now = Date.now()) {
  if (!latest || Math.floor(latest.time) > now) throw Error('Data de cópia inválida.')
  const file = join(dir, 'rehearsal.json')
  if (fs.existsSync(file)) {
    try {
      if (recent(read(file), latest, now)) return false
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
      console.warn(JSON.stringify({ operation: 'backup.proof', result: 'invalid', at: new Date(now).toISOString() }))
    }
  }
  // Invalidar primeiro para que o healthcheck não use o ensaio anterior após falha.
  fs.rmSync(file, { force: true })
  const result = await rehearse(latest.path)
  save(file, { name: basename(latest.path), modified: latest.time, checked: now, ...result })
  return true
}

function checkFresh(latest, dir, now = Date.now()) {
  if (!latest || Math.floor(latest.time) > now || now - latest.time > 26 * 3600000 ||
    !recent(read(join(dir, 'rehearsal.json')), latest, now, 3600000))
    throw Error('Backup ou ensaio de recuperação pendente.')
}

async function prepare(copies, source) {
  if (dirname(source) !== copies) throw Error('Destino de cópia inválido.')
  const result = await rehearse(source, true)
  save(join(copies, 'upgrade.json'), { name: basename(source), ...result })
  return result
}

async function checkpoint(copies, materialize = false) {
  const proof = read(join(copies, 'upgrade.json'))
  if (typeof proof.name !== 'string' || !proof.name.endsWith('.sqlite.enc'))
    throw Error('Ponto de recuperação inválido.')
  parseBackupName(proof.name.slice(0, -4))
  const source = join(copies, proof.name)
  const result = await rehearse(source, true)
  if (result.sourceVersion !== proof.sourceVersion || result.targetVersion !== proof.targetVersion)
    throw Error('A revisão do ensaio diverge. Use a mesma imagem da atualização.')
  if (!materialize) return result
  const { recover, readKey } = await import('../../scripts/ops/vault.mjs')
  const dir = join(copies, 'recovery')
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  if (fs.realpathSync(dir) !== dir) throw Error('Diretório de recuperação inválido.')
  return { ...result, filename: (await recover(source, dir, readKey())).filename }
}

module.exports = { periodic, checkFresh, prepare, checkpoint }
