const fs = require('node:fs')
const { join } = require('node:path')
const { databasePath } = require('../../Apps/api/src/core/runtime')
const { parseBackupName, checkFiles } = require('../../Apps/api/src/core/maintenance')
const { periodic } = require('./rehearsal.cjs')
const day = 86400000

function catalog(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.sqlite.enc'))
    .map((name) => {
      parseBackupName(name.slice(0, -4))
      const path = join(dir, name)
      checkFiles(path, { standalone: true })
      return { path, time: fs.statSync(path).mtimeMs }
    })
    .sort((a, b) => b.time - a.time)
}
async function backup(copies, action = 'backup', now = Date.now()) {
  const { seal, recover, readKey } = await import('../../scripts/ops/vault.mjs')
  const auto = join(copies, 'daily')
  fs.mkdirSync(auto, { recursive: true, mode: 0o700 })
  if (fs.realpathSync(auto) !== auto) throw Error('Diretório de cópias inválido.')
  const key = readKey()
  const recent = catalog(auto)
  if (action === 'daily') {
    if (recent.length && now - recent[0].time < day) return
    // Só as sete últimas automáticas. A cópia nova precisa ter passado pela restauração de ensaio.
    const created = await seal(databasePath(), auto, key)
    for (const file of recent.slice(6)) fs.unlinkSync(file.path)
    return created.filename
  }
  if (action === 'backup') return (await seal(databasePath(), copies, key)).filename
  const latest = [...recent, ...catalog(copies)].sort((a, b) => b.time - a.time)[0]
  if (!latest) throw Error('Nenhuma cópia disponível.')
  if (action === 'verify') {
    await recover(latest.path, copies, key, true)
    return latest.path
  }
  if (action !== 'restore-copy') throw Error('Operação desconhecida.')
  const recovery = join(copies, 'recovery')
  fs.mkdirSync(recovery, { recursive: true, mode: 0o700 })
  if (fs.realpathSync(recovery) !== recovery) throw Error('Diretório de recuperação inválido.')
  return (await recover(latest.path, recovery, key)).filename
}
function signal(copies, directory) {
  const latest = catalog(join(copies, 'daily'))[0]
  if (!latest) throw Error('Falta cópia diária.')
  const temp = join(directory, 'verified.tmp')
  fs.writeFileSync(temp, new Date(latest.time).toISOString(), { mode: 0o600 })
  fs.renameSync(temp, join(directory, 'verified'))
}
async function schedule(copies) {
  for (;;) {
    try {
      const file = await backup(copies, 'daily')
      const tested = await periodic(catalog(join(copies, 'daily'))[0], '/signals/state')
      signal(copies, '/signals/state')
      if (file || tested)
        console.log(JSON.stringify({ at: new Date().toISOString(), operation: 'backup.rehearsal', result: 'verified' }))
    } catch {
      fs.rmSync('/signals/state/verified', { force: true })
      console.error(JSON.stringify({ at: new Date().toISOString(), operation: 'backup.rehearsal', result: 'failed' }))
    }
    await new Promise((resolve) => setTimeout(resolve, 3600000))
  }
}
module.exports = { backup, schedule, catalog, signal }
