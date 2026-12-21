import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statfsSync } from 'node:fs'
import { createServer } from 'node:net'
import { delimiter, join } from 'node:path'

function validPort(port) {
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

export const ports = {
  get api() {
    const value = process.env.PORT
    return /^\d{1,5}$/.test(value) && validPort(Number(value)) ? Number(value) : 3001
  },
  Pro: 5173, Kids: 8081, Tutors: 8082, site: 3000, Institution: 5174, Admin: 5175,
}

// Apenas sonda o loopback. O processo que iniciar depois ainda precisa tratar EADDRINUSE.
export async function checkPort(port) {
  if (!validPort(port)) return false
  return new Promise(resolve => {
    const server = createServer(socket => socket.destroy())
    server.once('error', () => resolve(false))
    server.listen({ port, host: '127.0.0.1', exclusive: true }, () => {
      server.close(error => resolve(!error))
    })
  })
}

function npmVersion() {
  const options = ['--version', '--logs-max=0', '--no-update-notifier']
  const win = process.platform === 'win32'
  const result = spawnSync(win ? 'cmd.exe' : 'npm',
    win ? ['/d', '/c', 'npm.cmd', ...options] : options,
    { encoding: 'utf8', timeout: 5000, windowsHide: true })
  const version = result.stdout?.trim()
  return result.status === 0 && /^\d+\.\d+\.\d+$/.test(version) ? version : null
}

function hasLockfile(app) {
  try {
    const lock = JSON.parse(readFileSync(`Apps/${app}/package-lock.json`, 'utf8'))
    return Boolean(lock.lockfileVersion && lock.packages?.[''])
  } catch {
    return false
  }
}

function hasTool(tool) {
  const extensions = process.platform === 'win32' ? ['.cmd', '.exe', '.bat'] : ['']
  return (process.env.PATH ?? '').split(delimiter).some(dir =>
    dir && extensions.some(ext => existsSync(join(dir, tool + ext))))
}

export async function doctor() {
  const failures = []
  const npm = npmVersion()
  console.log('Node', process.version, '· npm', npm ?? 'indisponível')
  if (!npm) failures.push('Instale o npm ou confira o PATH.')
  try {
    const disk = statfsSync('.')
    console.log('Espaço livre no projeto (GiB)', (disk.bavail * disk.bsize / 2 ** 30).toFixed(2))
    if (!disk.bavail) failures.push('Sem espaço disponível no disco.')
  } catch {
    console.log('Não foi possível consultar o espaço livre.')
  }

  for (const [app, port] of Object.entries(ports)) {
    if (['Institution','Admin'].includes(app) && !existsSync('Apps/' + app + '/package.json')) {
      console.log(app, 'ainda indisponível.')
      continue
    }
    const lock = hasLockfile(app)
    if (!lock) failures.push(`Confira Apps/${app}/package-lock.json.`)
    console.log(app, '· lockfile', lock ? 'legível' : 'ausente ou inválido',
      '· porta', port, await checkPort(port) ? 'livre' : 'indisponível')
  }

  console.log('Ferramentas opcionais detectadas pelo PATH')
  for (const tool of ['java', 'sdkmanager', 'adb', 'xcodebuild', 'eas']) {
    console.log(tool, hasTool(tool) ? 'encontrada' : 'não encontrada')
  }
  console.log('Variáveis do processo para builds, conforme o destino')
  for (const key of ['FALA_API_URL_DEV', 'FALA_API_URL_STAGING', 'FALA_API_URL_PRODUCTION', 'EXPO_PUBLIC_API_BASE_URL']) {
    console.log(key, process.env[key]?.trim() ? 'definida' : 'ausente')
  }
  if (failures.length) throw new Error(failures.join(' '))
}
