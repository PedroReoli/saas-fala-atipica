import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, copyFileSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

function isolated(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'fala-cli-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  copyFileSync('fala', join(cwd, 'fala'))
  writeFileSync(
    join(cwd, 'docker'),
    `#!/bin/sh
echo "$FALA_DOMAIN $FALA_BIND $*" >> calls
if [ "$FAIL" = "$*" ]; then exit 1; fi
case "$*" in
  *" ps -q api"|*" ps -q gateway") echo container ;;
  "inspect --type container "*) echo sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa ;;
esac
if [ "$1" = info ]; then echo "\${ENGINE:-25.0.0}"; fi
`,
    { mode: 0o700 },
  )
  const env = { PATH: cwd + ':' + process.env.PATH }
  return {
    cwd,
    env,
    run: (...args) => spawnSync('sh', ['fala', ...args], { cwd, env }),
    calls: () => readFileSync(join(cwd, 'calls'), 'utf8'),
  }
}

test('instalação local mantém loopback e não migra ao reiniciar', (t) => {
  const { run, calls } = isolated(t)
  assert.equal(run('install').status, 0)
  assert.equal(run('install').status, 1)
  assert.equal(run('up').status, 0)
  assert.match(calls(), /localhost 127\.0\.0\.1 .*build api gateway/)
  assert.equal(calls().match(/maintenance init/g).length, 1)
  assert.doesNotMatch(calls(), /migrate-confirmed/)
})
test('domínio explícito permanece nos comandos posteriores e entradas inválidas não chamam Docker', (t) => {
  const { cwd, run, calls } = isolated(t)
  for (const domain of ['-x', 'test.com;id', 'a.dev\nb.dev', 'https://test.dev', 'test.com:8080'])
    assert.equal(run('install', domain).status, 2)
  assert.equal(existsSync(join(cwd, 'calls')), false)
  assert.equal(run('install', 'fala.example.org').status, 0)
  assert.equal(run('check', 'outro.example.org').status, 2)
  assert.equal(run('status').status, 0)
  assert.match(calls(), /fala.example.org 0.0.0.0 .*maintenance status/)
  assert.equal(run('upgrade-confirmed').status, 0)
  assert.match(calls(), /image tag sha256:.* fala-api:recovery-/)
  assert.match(calls(), /image tag sha256:.* fala-web:recovery-/)
  assert.match(calls(), /stop snapshots api[\s\S]*migrate-confirmed[\s\S]*verify-upgrade[\s\S]*up -d --wait[\s\S]*control.cjs health/)
  assert.equal(existsSync(join(cwd, '.fala-upgrade.lock')), false)
})
test('falha de inicialização aborta antes de abrir portas', (t) => {
  const { cwd, run, calls, env } = isolated(t)
  env.FAIL = 'compose --env-file /dev/null -f compose.yaml run --rm --no-deps maintenance init'
  assert.equal(run('install').status, 1)
  assert.doesNotMatch(calls(), /up -d/)
  assert.equal(existsSync(join(cwd, '.fala-domain')), false)
})
test('Compose não expõe API, cópias ou chaves ao proxy', () => {
  const config = JSON.parse(
    execFileSync(
      'docker',
      ['compose', '--env-file', '/dev/null', '--profile', 'tools', 'config', '--format', 'json'],
      { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: process.env.HOME } },
    ),
  )
  const { api, gateway, snapshots, maintenance } = config.services
  assert.equal(api.network_mode, 'service:gateway')
  assert.equal(api.ports, undefined)
  assert.ok(gateway.ports.every((port) => port.host_ip === '127.0.0.1'))
  assert.deepEqual(gateway.volumes.map((v) => v.target).sort(), ['/config', '/data'])
  assert.ok(api.volumes.every((v) => v.target === '/state' || (['/keys','/signals'].includes(v.target) && v.read_only)))
  assert.equal(api.volumes.find(v=>v.target==='/signals').read_only,true)
  assert.equal(snapshots.volumes.find(v=>v.target==='/signals').source,api.volumes.find(v=>v.target==='/signals').source)
  assert.equal(snapshots.network_mode, 'none')
  assert.equal(maintenance.network_mode, 'none')
  assert.ok(snapshots.volumes.find((v) => v.target === '/state').read_only)
})
test('diagnóstico somente leitura e instalação recusada sem Engine compatível', (t) => {
  const { run, calls, env, cwd } = isolated(t)
  assert.equal(run('doctor', 'fala.example.org').status, 0)
  env.ENGINE = '24.0.5'
  assert.equal(run('install').status, 1)
  env.FAIL = 'info --format {{.ServerVersion}}'
  assert.equal(run('doctor').status, 1)
  assert.equal(run('install').status, 1)
  assert.doesNotMatch(calls(), /build|maintenance|up -d/)
  assert.equal(existsSync(join(cwd, '.fala-domain')), false)
})

test('falha de verificação do ponto anterior bloqueia início da versão nova', (t) => {
  const { cwd, run, calls, env } = isolated(t)
  writeFileSync(join(cwd, '.fala-domain'), 'localhost\n')
  env.FAIL = 'compose --env-file /dev/null -f compose.yaml run --rm --no-deps maintenance verify-upgrade'
  assert.equal(run('upgrade-confirmed').status, 1)
  assert.match(calls(), /maintenance migrate-confirmed/)
  assert.doesNotMatch(calls(), /up -d/)
  assert.equal(existsSync(join(cwd, '.fala-upgrade.lock')), false)
  delete env.FAIL
  assert.equal(run('verify-upgrade').status, 0)
  assert.equal(run('restore-upgrade').status, 0)
  assert.doesNotMatch(calls(), /up -d/)
})

test('ausência da imagem anterior interrompe antes da compilação ou parada', (t) => {
  const { cwd, run, calls, env } = isolated(t)
  writeFileSync(join(cwd, '.fala-domain'), 'localhost\n')
  env.FAIL = 'compose --env-file /dev/null -f compose.yaml ps -q gateway'
  assert.equal(run('upgrade-confirmed').status, 1)
  assert.doesNotMatch(calls(), /build api|stop snapshots|migrate-confirmed|up -d/)
})
