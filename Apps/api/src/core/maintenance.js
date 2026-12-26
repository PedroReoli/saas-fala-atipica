const { transaction } = require('./db')
const { DatabaseSync, backup } = require('node:sqlite')
const { createHash, randomUUID } = require('node:crypto')
const { chmodSync, copyFileSync, createReadStream, linkSync, lstatSync, mkdtempSync, rmSync } = require('node:fs')
const { basename, join } = require('node:path')
const { isDeepStrictEqual } = require('node:util')

function parseBackupName(name) {
  const match = /^fala-([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})-([a-f0-9]{64})\.sqlite$/.exec(name)
  if (!match) throw new Error('Informe apenas o nome do arquivo gerado pelo backup.')
  return { id: match[1], digest: match[2] }
}

function checkFiles(filename, { allowMissing = false, standalone = false } = {}) {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const info = lstatSync(filename + suffix, { throwIfNoEntry: false })
    if (!info) {
      if (!suffix && !allowMissing) throw new Error('Arquivo ausente. Verifique a origem da operação.')
      continue
    }
    if (!info.isFile() || info.nlink !== 1 || (standalone && suffix)) {
      throw new Error('Arquivo local inválido ou vinculado a outro caminho.')
    }
  }
}

function inspect(db) {
  if (db.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok' ||
      db.prepare('PRAGMA foreign_key_check').get()) {
    throw new Error('Integridade do banco inválida.')
  }
  const tables = db.prepare(`SELECT name FROM pragma_table_list
    WHERE schema = 'main' AND type = 'table' AND name NOT GLOB 'sqlite_*' ORDER BY name`).all()
  if (!tables.length) throw new Error('Banco sem tabelas.')
  const counts = Object.fromEntries(tables.map(({ name }) => {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) throw new Error('Tabela incompatível.')
    return [name, db.prepare(`SELECT count(*) AS total FROM "${name}"`).get().total]
  }))
  if (!counts.schema_migrations || !['users', 'children', 'links'].every(name => Object.hasOwn(counts, name))) {
    throw new Error('Base incompatível. Confira as migrações do FalaAtípica.')
  }
  const version = db.prepare('SELECT max(version) AS version FROM schema_migrations').get().version
  return { version, counts }
}

function readSnapshot(filename) {
  checkFiles(filename)
  const db = new DatabaseSync(filename, { readOnly: true })
  try {
    db.exec('PRAGMA trusted_schema = OFF; BEGIN')
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

function status(filename) {
  const db = readSnapshot(filename)
  try {
    return inspect(db)
  } finally {
    db.close()
  }
}

async function checksum(filename) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(filename)) hash.update(chunk)
  return hash.digest('hex')
}

function publish(copy, directory, name, summary) {
  const filename = join(directory, name)
  checkFiles(filename, { allowMissing: true, standalone: true })
  // Publicação atômica sem substituir um destino criado concorrentemente.
  try {
    linkSync(copy, filename)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    throw new Error('Destino já existe. A cópia anterior foi preservada.', { cause: error })
  }
  return { filename, ...summary }
}

async function createBackup(source, directory) {
  const temporary = mkdtempSync(join(directory, '.snapshot-'))
  try {
    const copy = join(temporary, 'snapshot.sqlite')
    // Uma leitura transacional fixa a mesma visão para a contagem e o backup, inclusive em WAL.
    const db = readSnapshot(source)
    let summary
    try {
      summary = inspect(db)
      await backup(db, copy)
    } finally {
      db.close()
    }
    chmodSync(copy, 0o600)
    const target = new DatabaseSync(copy)
    try {
      target.exec('PRAGMA trusted_schema = OFF; PRAGMA journal_mode = DELETE')
      if (!isDeepStrictEqual(inspect(target), summary)) throw new Error('Contagens divergentes.')
    } finally {
      target.close()
    }
    checkFiles(copy, { standalone: true })
    const name = `fala-${randomUUID()}-${await checksum(copy)}.sqlite`
    return publish(copy, directory, name, summary)
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}

// Uma sessão encerrada ou um convite revogado depois do backup não pode voltar a valer.
function invalidateAccess(filename) {
  const db = new DatabaseSync(filename)
  try {
    db.exec('PRAGMA trusted_schema = OFF')
    const expected = inspect(db)
    const revoked = transaction(db, () => {
      if (Object.hasOwn(expected.counts, 'google_recovery')) {
        const changed = db.prepare(
          'UPDATE google_recovery SET invalid_through=max(invalid_through,unixepoch()) WHERE id=1',
        ).run()
        if (changed.changes !== 1) throw Error('Falta o controle de recuperação de acesso.')
      }
      if (db.prepare("PRAGMA table_info(admin_accounts)").all().some(col => col.name === 'totp_step')) {
        db.exec('UPDATE admin_accounts SET totp_step=max(totp_step,unixepoch()/30) WHERE totp_digest IS NOT NULL')
      }
      if (expected.counts.admin_custody)
        db.exec('UPDATE admin_custody SET challenge=NULL,pending_hash=NULL,deadline=NULL')
      // Não restaurar autorização de escrita na agenda a partir de uma cópia antiga.
      if (expected.counts.org_facility_config)
        db.exec('UPDATE org_facility_config SET managers=0,version=version+1 WHERE managers=1')
      if (expected.counts.reservation_access)
        db.exec("UPDATE reservation_access SET scope='read',unit_id=NULL,revision=revision+1 WHERE scope<>'read'")
      // Uma revogação posterior ao backup não pode reabrir conversas privadas.
      if (expected.counts.family_entries)
        db.exec('UPDATE family_entries SET reader=NULL WHERE reader IS NOT NULL')
      if (expected.counts.beta_members)
        db.exec(`UPDATE beta_members SET state='suspended',revision=revision+1,
          updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE state IN ('active','invited')`)
      if (expected.counts.bulletins) db.exec("UPDATE bulletins SET closed=1")
      if (expected.counts.team_channels)
        db.exec('UPDATE team_channels SET closed_at=CURRENT_TIMESTAMP WHERE closed_at IS NULL')
      // Manter a trava fechada até o responsável definir outro PIN no Tutors.
      if (expected.counts.settings_pins)
        db.exec("UPDATE settings_pins SET pin_hash='reset-required'")
      // Um fator substituído após a cópia não pode voltar a autorizar acessos.
      if (expected.counts.workforce_mfa) {
        db.exec('DELETE FROM workforce_mfa')
        expected.counts.workforce_mfa = 0
      }
      const result = {
        sessions: db.prepare('DELETE FROM auth_sessions').run().changes,
        invitations: db.prepare('DELETE FROM invitations WHERE accepted IS NULL').run().changes,
      }
      if (Object.hasOwn(expected.counts, 'admin_sessions'))
        result.sessions += db.prepare('DELETE FROM admin_sessions').run().changes
      if (Object.hasOwn(expected.counts, 'org_invitations'))
        result.organizationInvitations = db.prepare('DELETE FROM org_invitations WHERE accepted_at IS NULL').run().changes
      if (expected.counts.care_transfers)
        result.transfers = db.prepare('DELETE FROM care_transfers').run().changes
      return result
    })
    if (revoked.transfers) expected.counts.care_transfers = 0
    expected.counts.auth_sessions = 0
    if (Object.hasOwn(expected.counts, 'session_devices')) expected.counts.session_devices = 0
    if (Object.hasOwn(expected.counts, 'admin_sessions')) expected.counts.admin_sessions = 0
    expected.counts.invitations -= revoked.invitations
    if (revoked.organizationInvitations) expected.counts.org_invitations -= revoked.organizationInvitations
    if (!isDeepStrictEqual(inspect(db), expected)) throw new Error('Contagens divergentes na restauração.')
    return { ...expected, revoked }
  } finally {
    db.close()
  }
}

async function restoreBackup(source, directory) {
  const { id, digest } = parseBackupName(basename(source))
  checkFiles(source, { standalone: true })
  const temporary = mkdtempSync(join(directory, '.snapshot-'))
  try {
    const copy = join(temporary, 'snapshot.sqlite')
    copyFileSync(source, copy)
    chmodSync(copy, 0o600)
    if (await checksum(copy) !== digest) throw new Error('Checksum do backup inválido.')
    return publish(copy, directory, `restaurado-${id}.sqlite`, invalidateAccess(copy))
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}

module.exports = { status, checkFiles, parseBackupName, restoreBackup, createBackup }
