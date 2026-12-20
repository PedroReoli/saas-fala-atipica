import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'

const require = createRequire(import.meta.url)
test('seletores de classes, atributos e combinadores usados por SVG', () => {
  const select = createRequire(require.resolve('react-native-svg/package.json'))('css-select')
  const rule = select.compile('svg > path.line[stroke="blue"]:not(.hidden)', { xmlMode: true })
  const path = { type: 'tag', name: 'path', parent: { type: 'tag', name: 'svg' },
    attribs: { class: 'line', stroke: 'blue' } }
  assert.equal(rule(path), true)
  path.attribs.class = 'line hidden'
  assert.equal(rule(path), false)
})

test('a seleção de caminhos do fingerprint inclui exceções e pastas ocultas', () => {
  const { isIgnoredPath } = require('@expo/fingerprint/build/utils/Path.js')
  const patterns = ['**/*.png', '!assets/**']
  assert.equal(isIgnoredPath('.cache/icon.png', patterns), true)
  assert.equal(isIgnoredPath('assets/icon.png', patterns), false)
  assert.equal(isIgnoredPath('app.json', patterns), false)
})

test('a exportação exige HTTPS externo e aceita a API de ensaio em loopback', async () => {
  globalThis.__DEV__ = false
  const previous = process.env.EXPO_PUBLIC_API_BASE_URL
  try {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://fora.example.invalid/api'
    await assert.rejects(import('../src/config/api.ts?http'), /HTTPS/)
    for (const url of ['http://127.0.0.1:18309/api', 'https://app.example.invalid/api']) {
      process.env.EXPO_PUBLIC_API_BASE_URL = url
      assert.equal((await import('../src/config/api.ts?' + encodeURIComponent(url))).API_BASE_URL, url)
    }
  } finally {
    delete globalThis.__DEV__
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL
    else process.env.EXPO_PUBLIC_API_BASE_URL = previous
  }
})
