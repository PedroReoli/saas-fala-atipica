import test from 'node:test'
import assert from 'node:assert/strict'
import { inventory, projects, generate } from './sbom.mjs'

test('todos os pacotes têm inventário local determinístico, sem URLs de download', () => {
  const bom = generate()
  assert.deepEqual(bom, generate())
  assert.equal(bom.components.length, 9)
  assert.deepEqual(
    bom.components.map((project) => project.properties[0].value),
    projects,
  )
  const libs = bom.components.flatMap((project) => project.components)
  assert.ok(libs.length > 1000)
  assert.equal(new Set(libs.map((lib) => lib['bom-ref'])).size, libs.length)
  assert.ok(libs.some((lib) => lib.purl.startsWith('pkg:npm/%40')))
  assert.ok(libs.every((lib) => lib.name && lib.version && lib.hashes.length === 1))
  assert.doesNotMatch(JSON.stringify(bom), /https?:\/\//)
})
test('rejeita pacote sem versão e integridade truncada', () => {
  const lock = (dep) =>
    JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'app' }, 'node_modules/test': dep } })
  assert.throws(() => inventory('example', lock({})))
  assert.throws(() => inventory('example', lock({ version: '1.0.0', integrity: 'sha512-eA==' })))
})
