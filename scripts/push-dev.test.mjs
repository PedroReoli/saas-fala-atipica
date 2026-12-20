import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plan } from './push-dev.mjs'
const defaults = {
  remote: 'https://github.com/PedroReoli/saas-fala-atipica.git',
  'symbolic-ref': 'codex/fala-atipica-product',
  status: '',
  'rev-parse': 'a'.repeat(40),
}
test('Push só inclui o commit revisado da branch de desenvolvimento e nenhum tag', () => {
  const args = plan((key) => defaults[key])
  assert.deepEqual(args, [
    'push',
    '--porcelain',
    '--no-follow-tags',
    'git@github.com:PedroReoli/saas-fala-atipica.git',
    defaults['rev-parse'] + ':refs/heads/codex/fala-atipica-product',
  ])
})
test('Push recusa repositório, branch ou revisão divergente e alterações locais', () => {
  for (const change of [
    { remote: 'https://example.invalid/fala' },
    { 'symbolic-ref': 'main' },
    { status: '?? novo' },
    { 'rev-parse': '' },
  ]) {
    const values = { ...defaults, ...change }
    assert.throws(() => plan((key) => values[key]))
  }
})
