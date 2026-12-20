import { lstatSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import maintenance from '../../Apps/api/src/core/maintenance.js'

const root = fileURLToPath(new URL('../../', import.meta.url))

function localDirectory(parts, create) {
  let dir = root
  for (const part of parts) {
    dir = join(dir, part)
    const info = lstatSync(dir, { throwIfNoEntry: false })
    if (info && !info.isDirectory()) throw new Error('Diretório inválido. Não use links simbólicos.')
    if (!info && create) mkdirSync(dir, { mode: 0o700 })
  }
  return dir
}

function report(result) {
  if (result.filename) console.log('Arquivo verificado', result.filename)
  console.log('Versão', result.version, '· registros por tabela', result.counts)
  if (result.revoked) console.log('Sessões e convites pendentes invalidados', result.revoked)
  return result
}

export async function storage(action, args) {
  const confirmed = args.at(-1) === '--confirm'
  const values = confirmed ? args.slice(0, -1) : args
  const [command, name] = values
  const allowed = action === 'database' ? ['status', 'init', 'seed'] : action === 'backup' ? ['create', 'restore'] : []
  if (!allowed.includes(command) || values.length !== (command === 'restore' ? 2 : 1) ||
      (command === 'status' && confirmed)) {
    throw new Error('Operação local inválida. Consulte a ajuda.')
  }
  const restore = command === 'restore' ? maintenance.parseBackupName(name) : null
  const local = ['Apps', 'api', '.local']
  const database = join(localDirectory(local, false), 'fala.sqlite')
  const backups = action === 'backup' ? localDirectory(['backups'], false) : null
  if (command === 'status') return report(maintenance.status(database))

  const target = restore ? join(root, ...local, `restaurado-${restore.id}.sqlite`)
    : command === 'create' ? backups : database
  console.log(confirmed ? 'Execução local' : 'Prévia local', command, '· destino', target)
  if (restore) console.log('A restauração invalida sessões e convites pendentes apenas na cópia.')
  if (!confirmed) {
    console.log('Para executar, repita o comando com --confirm.')
    return
  }

  if (restore) {
    return report(await maintenance.restoreBackup(join(backups, name), localDirectory(local, true)))
  }
  if (command === 'create') {
    return report(await maintenance.createBackup(database, localDirectory(['backups'], true)))
  }
  maintenance.checkFiles(database, { allowMissing: command === 'init' })
  if (command === 'init') {
    const { openDatabase } = await import('../../Apps/api/src/core/db.js')
    localDirectory(local, true)
    openDatabase(database).close()
  } else {
    const password = process.env.FALA_DEMO_PASSWORD
    if (!password?.trim()) throw new Error('Defina FALA_DEMO_PASSWORD para carregar os dados sintéticos.')
    const { seed } = await import('../../Apps/api/src/seed.js')
    const db = new DatabaseSync(database)
    try {
      db.exec('PRAGMA trusted_schema = OFF; PRAGMA busy_timeout = 3000')
      await seed(db, password)
    } finally {
      db.close()
    }
  }
  return report(maintenance.status(database))
}
