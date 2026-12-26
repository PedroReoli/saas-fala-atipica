import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createConnection, Server } from 'node:net'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { ports, checkPort } from './doctor.mjs'
import { c, createLiveBoard, supportsInteractive } from './ui.mjs'

const host = '127.0.0.1'
const windows = process.platform === 'win32'
const expoPreload = new URL('?metro', import.meta.url).href

// No Expo, --localhost muda a URL anunciada. O Metro ainda chama listen
// sem host. Restringir a escuta TCP apenas no processo iniciado com --import.
if (import.meta.url === expoPreload) {
  const listen = Server.prototype.listen
  Server.prototype.listen = function (options, ...args) {
    if (typeof options === 'number' || (typeof options === 'string' && /^\d+$/.test(options))) {
      if (typeof args[0] === 'string' || args[0] == null) args[0] = host
      else args.unshift(host)
    } else if (options && typeof options === 'object' && 'port' in options) {
      options = { ...options, host }
    }
    return listen.call(this, options, ...args)
  }
}

const vite = 'node_modules/vite/bin/vite.js'
const expo = 'node_modules/expo/bin/cli'
const entries = {
  api: 'server.js',
  Pro: vite,
  Kids: expo,
  Tutors: expo,
  site: 'node_modules/next/dist/bin/next',
  Institution: vite,
  Admin: vite,
}

function command(name,demoPassword) {
  const cwd = resolve('Apps', name)
  const entry = demoPassword && name==='api' ? 'sandbox/demo.js' : entries[name]
  if (!existsSync(resolve(cwd, 'package.json'))) throw Error(`${name} indisponível neste clone.`)
  if (!existsSync(resolve(cwd, entry)) || !existsSync(resolve(cwd, 'node_modules'))) {
    throw Error(`Faltam arquivos de ${name}. Confira o clone e instale as dependências.`)
  }
  const port = String(ports[name])
  const args = entry === expo
    ? ['--import', expoPreload, entry, 'start', '--localhost', '--port', port, '--max-workers', '1']
    : entry === vite
      ? [entry, '--host', host, '--port', port, '--strictPort']
      : name === 'site' ? [entry, 'dev', '-H', host, '-p', port] : [entry]
  const base = `http://${host}:${ports.api}/api`
  const env = {
    ...process.env,
    NODE_ENV: 'development',
    PORT: port,
    EXPO_PUBLIC_FALA_ENV: 'dev',
    VITE_FALA_ENV: 'dev',
    EXPO_PUBLIC_API_BASE_URL: base,
    VITE_API_BASE_URL: base,
    EXPO_OFFLINE: '1',
    NEXT_TELEMETRY_DISABLED: '1',
    EXPO_NO_TELEMETRY: '1',
  }
  if (entry === expo || demoPassword) env.CI = '1'
  else if (process.stdout.isTTY && !process.env.NO_COLOR) env.FORCE_COLOR = '1'
  if(demoPassword){
    for(const key of Object.keys(env))if(key.startsWith('FALA_'))delete env[key]
    if(name==='api')env.FALA_DEMO_PASSWORD=demoPassword
    env.VITE_GOOGLE_CLIENT_ID=''
    env.EXPO_NO_DOTENV='1'
    env.BROWSER='none'
  }
  return { name, cwd, args, env }
}

function probePort(port) {
  return new Promise(resolve => {
    const socket = createConnection({ host, port })
    const done = ok => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(ok)
    }
    socket.setTimeout(300)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })
}

async function waitUntilReady(name, port, signal, board) {
  const deadline = Date.now() + 30_000
  while (!signal.aborted && Date.now() < deadline) {
    if (await probePort(port)) {
      if (!signal.aborted) {
        if (board) board.update(name, 'ready')
        else console.log(`${c.green('✔')} ${c.bold(name)} pronto em ${c.brand(`http://${host}:${port}`)}`)
      }
      return true
    }
    await wait(250, undefined, { signal }).catch(() => {})
  }
  return false
}

function pipeOutput(stream, name, isError, board) {
  if (!stream) return
  let buffer = ''
  stream.setEncoding('utf8')
  stream.on('data', chunk => {
    buffer += chunk
    const parts = buffer.split(/\r?\n/)
    buffer = parts.pop() ?? ''
    for (const line of parts) board.log(name, line, isError)
  })
  stream.on('end', () => {
    if (buffer) board.log(name, buffer, isError)
  })
}

function stop(child, signal) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return
  if (windows) {
    const result = spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    if (result.status !== 0) child.kill()
    return
  }
  try {
    // Cada filho abre um grupo próprio. Next também inicia um worker.
    process.kill(-child.pid, signal)
  } catch (error) {
    if (error.code !== 'ESRCH') throw error
  }
}

export async function start(app,demoPassword) {
  if (app !== 'all' && !Object.hasOwn(entries, app)) throw Error('Aplicação inválida.')
  if (process.env.PORT !== undefined && (!/^\d{1,5}$/.test(process.env.PORT) || Number(process.env.PORT) !== ports.api)) {
    throw Error('PORT inválida. Use uma porta da API entre 1 e 65535.')
  }
  const names = app === 'all'
    ? Object.keys(entries).filter(name=>!demoPassword||name!=='site').filter(name => !['Institution','Admin'].includes(name) || existsSync('Apps/' + name + '/package.json'))
    : [app]
  const used = new Set()
  for (const name of new Set(['api', ...names])) {
    const port = Number(ports[name])
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error(`Porta inválida para ${name}.`)
    if (used.has(port)) throw Error(`Porta ${port} repetida. Ajuste PORT da API.`)
    used.add(port)
    if (names.includes(name) && !await checkPort(port)) {
      throw Error(`Porta ${port} de ${name} ocupada ou indisponível. Se já estiver rodando, acesse http://${host}:${port} ou encerre o processo anterior. Nenhum processo foi iniciado.`)
    }
  }
  const commands = names.map(name=>command(name,demoPassword))
  const children = []
  const exits = []
  const readyAbort = new AbortController()
  const useBoard = supportsInteractive()
  const board = useBoard
    ? createLiveBoard(
        commands.map(({ name, env }) => ({ name, port: Number(env.PORT), url: `http://${host}:${env.PORT}` })),
        commands.length > 1 ? 'Conjunto de aplicações em execução' : `${commands[0].name} em execução`,
      )
    : null
  let failedName = null
  let cancel
  const interrupted = new Promise(resolve => { cancel = () => resolve(null) })
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP']
  for (const signal of signals) process.on(signal, cancel)
  try {
    for (const { name, cwd, args, env } of commands) {
      if (!board) console.log(`Iniciando ${c.bold(name)} em ${c.brand(`http://${host}:${env.PORT}`)} ${c.muted('(desenvolvimento)')}`)
      const child = spawn(process.execPath, args, {
        cwd, env, detached: !windows, stdio: ['ignore', board ? 'pipe' : 'inherit', board ? 'pipe' : 'inherit'],
      })
      if (board) {
        pipeOutput(child.stdout, name, false, board)
        pipeOutput(child.stderr, name, true, board)
      }
      children.push(child)
      exits.push(new Promise(resolve => {
        child.once('error', error => {
          board?.update(name, 'failed', String(error.code))
          resolve({ name, reason: error.code })
        })
        child.once('close', (code, signal) => {
          if (board && !readyAbort.signal.aborted && code !== 0) {
            board.update(name, 'failed', `saída ${signal ?? code}`)
          }
          resolve({ name, code, reason: signal ?? code })
        })
      }))
    }
    if (commands.length) {
      Promise.all(commands.map(({ name, env }) => waitUntilReady(name, Number(env.PORT), readyAbort.signal, board)))
        .then(results => {
          if (!board && !readyAbort.signal.aborted && results.some(Boolean)) {
            console.log(c.muted('  Pressione Ctrl+C para encerrar.\n'))
          }
        })
        .catch(() => {})
    }
    const first = await Promise.race([interrupted, ...exits])
    if (first && (first.code !== 0 || (commands.length > 1 && !(demoPassword && first.name==='api')))) {
      failedName = first.name
      throw Error(`${first.name} encerrou inesperadamente (${first.reason}).`)
    }
  } finally {
    readyAbort.abort()
    const terminate = signal => children.forEach(child => stop(child, signal))
    const timer = setTimeout(() => terminate('SIGKILL'), 4000)
    try {
      terminate('SIGTERM')
      await Promise.all(exits)
    } finally {
      clearTimeout(timer)
      for (const signal of signals) process.off(signal, cancel)
      board?.close(failedName)
    }
  }
}
