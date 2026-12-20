import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { bump, nextVersion } from './bump.mjs'
import { parse } from './catalog.mjs'
test('bump rejeita atalhos e versões ambíguas', () => {
  assert.equal(nextVersion('2.3.9', 'minor'), '2.4.0')
  assert.equal(nextVersion('2.3.9', 'major'), '3.0.0')
  assert.throws(() => nextVersion('2.3.1-dev', 'patch'))
  for (const args of [
    ['bump', '../x', 'patch'],
    ['bump', 'Kids', 'patch', 'x'],
    ['bump', 'Kids', '__proto__'],
  ])
    assert.throws(() => parse(args))
})
test('prévia intacta, alteração conjunta e divergência não deixa atualização parcial', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'fala-version-'))
  const cwd = process.cwd()
  t.after(() => {
    process.chdir(cwd)
    rmSync(root, { recursive: true, force: true })
  })
  process.chdir(root)
  mkdirSync('Apps/Kids', { recursive: true })
  const pkg = { name: 'kids', version: '1.0.0' }
  function put(name, value) {
    writeFileSync('Apps/Kids/' + name + '.json', JSON.stringify(value))
  }
  function read(name) {
    return JSON.parse(readFileSync('Apps/Kids/' + name + '.json'))
  }
  put('package', pkg)
  put('package-lock', { ...pkg, packages: { '': pkg } })
  put('app', { expo: { version: pkg.version, android: { versionCode: 8 }, ios: { buildNumber: '3' } } })
  const job = { app: 'Kids', increment: 'patch' }
  bump(job)
  assert.deepEqual(read('package'), pkg)
  bump({ ...job, confirmed: true })
  assert.equal(read('package-lock').packages[''].version, '1.0.1')
  assert.deepEqual(read('app').expo, {
    version: '1.0.1',
    android: { versionCode: 9 },
    ios: { buildNumber: '4' },
  })
  put('app', { expo: { version: '0.9.0' } })
  assert.throws(() => bump({ ...job, confirmed: true }), /divergente/)
  assert.equal(read('package').version, '1.0.1')
})
