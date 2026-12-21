import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { manifest, localRows, plan, schema } from './rollback.mjs'

const now = Date.parse('2026-12-21T00:00:00.000Z')
function fixture() {
  const images = ['fala-api:v2.0.0', 'fala-web:v2.0.0', 'fala-api:v1.10.0', 'fala-web:v1.10.0'].map(
    (tag, i) => ({
      Id: 'sha256:' + String(i).repeat(64),
      RepoTags: [tag],
      Os: 'linux',
      Architecture: 'amd64',
      Config: { Env: ['TESTE_PRIVADO'] },
    }),
  )
  const current = manifest('v2.0.0', 'localhost', images)
  const target = manifest('v1.10.0', 'localhost', images)
  return {
    current,
    target,
    images,
    running: { api: current.api, web: current.web, snapshots: current.api },
    database: localRows(),
    backup: { verifiedAt: new Date(now - 3600000).toISOString(), schemaSha256: current.schema.sha256 },
  }
}
test('inventário local e plano determinístico, sem mutação ou dados do ambiente', () => {
  const data = fixture()
  const before = JSON.stringify(data)
  const result = plan(data, now)
  assert.equal(result.applied, false)
  assert.equal(result.status, 'revisao-manual')
  assert.equal(JSON.stringify(data), before)
  assert.doesNotMatch(JSON.stringify([result, data.target]), /TESTE_PRIVADO/)
  assert.deepEqual(schema(data.database), data.target.schema)
})
test('recusa etiquetas móveis, imagens divergentes e restauração sem verificação', () => {
  for (const change of [
    (d) => (d.current.tag = 'latest'),
    (d) => (d.target.tag = 'local'),
    (d) => (d.target.tag = 'v2.0.0'),
    (d) => (d.target.tag = 'v2.1.0'),
    (d) => (d.target.domain = 'app.example.org'),
    (d) => d.images.pop(),
    (d) => d.images.push(d.images[0]),
    (d) => (d.images[2].Id = d.images[0].Id),
    (d) => (d.images[1].Architecture = 'arm64'),
    (d) => (d.running.snapshots = d.target.api),
    (d) => d.database.pop(),
    (d) => d.database.shift(),
    (d) => (d.database[0].checksum = 'a'.repeat(64)),
    (d) => (d.target.schema.sha256 = 'b'.repeat(64)),
    (d) => delete d.backup,
    (d) => (d.backup.verifiedAt = new Date(now + 1).toISOString()),
    (d) => (d.backup.verifiedAt = new Date(now - 86400001).toISOString()),
  ]) {
    const data = fixture()
    change(data)
    assert.throws(() => plan(data, now))
  }
})
test('CLI offline não aceita execução e não ecoa JSON malformado', () => {
  for (const action of ['plan', 'apply']) {
    const result = spawnSync(process.execPath, ['deploy/docker/rollback.mjs', action], {
      input: 'TESTE_PRIVADO',
      env: { PATH: '' },
      encoding: 'utf8',
    })
    assert.equal(result.status, 1)
    assert.doesNotMatch(result.stderr, /TESTE_PRIVADO/)
  }
})
