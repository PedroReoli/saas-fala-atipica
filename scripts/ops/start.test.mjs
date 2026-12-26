import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { ports } from './doctor.mjs'
import { start } from './start.mjs'

async function reserve(t) {
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { if (server.listening) server.close() })
  return server
}

async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'Fala teste '))
  const previous = process.cwd()
  const envPort = process.env.PORT
  const original = { ...ports }
  process.chdir(root)
  t.after(() => {
    process.chdir(previous)
    if (envPort === undefined) delete process.env.PORT
    else process.env.PORT = envPort
    for (const key of Object.keys(original)) if (key !== 'api') ports[key] = original[key]
    rmSync(root, { recursive: true, force: true })
  })
  const reservations = []
  for (const name of Object.keys(ports)) {
    const server = await reserve(t)
    const port = server.address().port
    if (name === 'api') process.env.PORT = String(port)
    else ports[name] = port
    reservations.push(server)
  }
  for (const server of reservations) await new Promise(resolve => server.close(resolve))
  return (name, file, script) => {
    const base = join('Apps', name)
    mkdirSync(join(base, 'node_modules'), { recursive: true })
    mkdirSync(dirname(join(base, file)), { recursive: true })
    writeFileSync(join(base, 'package.json'), '{}')
    writeFileSync(join(base, file), script)
  }
}

test('rejeita nomes, porta ocupada e porta duplicada sem encerrar o dono', async t => {
  await fixture(t)
  await assert.rejects(start('../api'), /inválida/)
  await assert.rejects(start('Institution'), /indisponível/)
  process.env.PORT = '70000'
  await assert.rejects(start('api'), /PORT inválida/)
  const other = await reserve(t)
  process.env.PORT = String(other.address().port)
  await assert.rejects(start('all'), /ocupada/)
  assert.ok(other.listening)
  process.env.PORT = String(ports.Pro)
  await assert.rejects(start('Pro'), /repetida/)
})

test('Expo escuta só no loopback e aponta para a API configurada', async t => {
  const app = await fixture(t)
  app('Kids', 'node_modules/expo/bin/cli', `
    const server = require('node:net').createServer()
    const { PORT, NODE_ENV, VITE_API_BASE_URL, EXPO_PUBLIC_API_BASE_URL, VITE_FALA_ENV, EXPO_PUBLIC_FALA_ENV } = process.env
    server.listen(Number(PORT), undefined, () => {
      require('node:fs').writeFileSync('result', JSON.stringify([
        server.address().address, PORT, NODE_ENV, VITE_API_BASE_URL, EXPO_PUBLIC_API_BASE_URL, VITE_FALA_ENV, EXPO_PUBLIC_FALA_ENV
      ]))
      server.close()
    })
  `)
  await start('Kids')
  const base = 'http://127.0.0.1:' + ports.api + '/api'
  assert.deepEqual(JSON.parse(readFileSync('Apps/Kids/result', 'utf8')),
    ['127.0.0.1', String(ports.Kids), 'development', base, base, 'dev', 'dev'])
})

test('verifica o conjunto antes de iniciar e encerra os irmãos em falha', async t => {
  const app = await fixture(t)
  const worker = `
    require('node:fs').writeFileSync('pid', String(process.pid))
    setTimeout(() => process.exit(8), 8000)
  `
  app('api', 'server.js', worker)
  app('Kids', 'node_modules/expo/bin/cli', worker)
  app('Tutors', 'node_modules/expo/bin/cli', worker)
  app('Pro', 'node_modules/vite/bin/vite.js', worker)
  await assert.rejects(start('all'), /site/)
  assert.ok(!existsSync('Apps/api/pid'))
  app('site', 'node_modules/next/dist/bin/next', `
    setInterval(() => {
      if (['api','Kids','Tutors','Pro'].every(name => require('node:fs').existsSync('../'+name+'/pid'))) process.exit(7)
    }, 20)
  `)
  await assert.rejects(start('all'), /site.*7/)
  for (const name of ['api', 'Kids', 'Tutors', 'Pro']) {
    const pid = Number(readFileSync('Apps/' + name + '/pid'))
    assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' })
  }
})

test('Ctrl+C encerra o processo individual e libera o manipulador', async t => {
  const app = await fixture(t)
  app('api', 'server.js', "require('node:fs').writeFileSync('ready','1');setTimeout(()=>process.exit(9),5000)")
  const count = process.listenerCount('SIGINT')
  const running = start('api')
  const signal = async () => {
    for (let n = 0; n < 100; n++) {
      if (existsSync('Apps/api/ready')) return process.emit('SIGINT')
      await wait(20)
    }
    assert.fail('API de teste não iniciou')
  }
  await Promise.all([running, signal()])
  assert.equal(process.listenerCount('SIGINT'), count)
})
