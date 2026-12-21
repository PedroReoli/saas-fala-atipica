const { createHash } = require('node:crypto')
const { readdirSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const { types } = require('node:util')

function transaction(db, fn) {
  if (types.isAsyncFunction(fn)) throw new TypeError('A transação exige uma função síncrona.')
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn(db)
    if (typeof result?.then === 'function') {
      throw new TypeError('A transação não aceita promessas.')
    }
    db.exec('COMMIT')
    return result
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}

function migrate(db, allowChanges=true) {
  const dir = join(__dirname, '../../migrations')
  const files = readdirSync(dir)
    .filter(name => name.endsWith('.sql'))
    .map(name => {
      const match = /^(\d+)[-_][\w-]+\.sql$/.exec(name)
      if (!match) throw new Error('Nome de migração inválido.')
      const sql = readFileSync(join(dir, name), 'utf8').replaceAll('\r\n', '\n')
      const checksum = createHash('sha256').update(sql).digest('hex')
      return { version: Number(match[1]), name, checksum, sql }
    })
    .sort((a, b) => a.version - b.version)

  if (!files.length) throw new Error('Nenhuma migração disponível.')
  if (allowChanges) db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    checksum TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) STRICT`)
  const applied = db.prepare('SELECT version, name, checksum FROM schema_migrations ORDER BY version').all()
  for (const [index, row] of applied.entries()) {
    const file = files[index]
    if (file?.version !== row.version || file.name !== row.name || file.checksum !== row.checksum) {
      throw new Error('As migrações aplicadas divergem dos arquivos. Verifique a versão antes de continuar.')
    }
  }
  if (!allowChanges) {
    if (applied.length !== files.length) throw Error('Migração pendente. Verifique a cópia antes de migrar.')
    return
  }
  const record = db.prepare('INSERT INTO schema_migrations (version, name, checksum) VALUES (?, ?, ?)')
  for (const file of files.slice(applied.length)) {
    db.exec(file.sql)
    record.run(file.version, file.name, file.checksum)
  }
}

function openDatabase(filename, { migrateSchema = true } = {}) {
  const db = new DatabaseSync(filename, { enableForeignKeyConstraints: true })
  try {
    db.exec('PRAGMA busy_timeout = 3000; PRAGMA trusted_schema = OFF')
    transaction(db, () => migrate(db, migrateSchema))
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

module.exports = { openDatabase, transaction }
