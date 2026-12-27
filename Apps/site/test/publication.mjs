import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

// Compila só os três módulos. Também verifica os tipos da versão instalada do Next.
const require = createRequire(import.meta.url)
const out = mkdtempSync(join(tmpdir(), 'fala-site-'))
const previous = process.env.FALA_SITE_ORIGIN
let metadata, robots, sitemap
before(() => {
  execFileSync(process.execPath, [
    require.resolve('typescript/bin/tsc'), '--outDir', out, '--target', 'ES2020',
    '--module', 'commonjs', '--strict', '--skipLibCheck',
    'src/publication.ts', 'src/app/robots.ts', 'src/app/sitemap.ts',
  ], { cwd: new URL('../', import.meta.url), stdio: 'inherit' })
  metadata = require(join(out, 'publication.js')).metadata
  robots = require(join(out, 'app/robots.js'))
  sitemap = require(join(out, 'app/sitemap.js'))
})
after(() => {
  if (previous === undefined) delete process.env.FALA_SITE_ORIGIN
  else process.env.FALA_SITE_ORIGIN = previous
  rmSync(out, { recursive: true, force: true })
})

const eligible = ['/', '/aplicacoes/', '/sobre/', '/parcerias/', '/profissionais/', '/patrocinio/', '/privacidade/', '/apresentacoes/projeto/', '/apresentacoes/familias/', '/apresentacoes/instituicoes/', '/apresentacoes/psicologos/', '/ciencia/', '/jogos/', '/pesquisa/', '/confianca/', '/colaboradores/']
const historical = ['/apresentacao/', '/doacao/', '/timeline/', '/usabilidade/', '/usabilidade/analise/']
const origin = 'https://projeto.example.invalid'

function checkUnpublished() {
  assert.deepEqual(sitemap.default(), [])
  assert.deepEqual(robots.default(), { rules: { userAgent: '*', allow: '/' } })
  for (const path of [...eligible, ...historical]) {
    const result = metadata(path, 'Título', 'Descrição')
    assert.equal(result.robots.index, false)
    assert.equal(result.alternates, undefined)
    assert.equal(result.openGraph.url, undefined)
  }
}

test('exportação estática sem domínio mantém noindex e omite URLs', () => {
  delete process.env.FALA_SITE_ORIGIN
  assert.equal(robots.dynamic, 'force-static')
  assert.equal(sitemap.dynamic, 'force-static')
  checkUnpublished()
})

test('origem inválida não publica endereços nem dados de acesso', () => {
  for (const value of ['', 'http://site.invalid', 'https://', 'https://a:99999', 'https://a/b',
    'https://a/..', 'https://a?x', 'https://a#', 'https://conta:senha@a', 'https://a\\b', '//a']) {
    process.env.FALA_SITE_ORIGIN = value
    checkUnpublished()
  }
})

test('sitemap contém apenas as dezesseis canônicas, sem datas inventadas', () => {
  process.env.FALA_SITE_ORIGIN = origin + '/'
  assert.deepEqual(sitemap.default(), eligible.map(path => ({ url: origin + path })))
  assert.equal(robots.default().sitemap, origin + '/sitemap.xml')
  for (const path of eligible) {
    const result = metadata(path, 'Título', 'Descrição')
    assert.equal(result.title, 'Título')
    assert.equal(result.description, 'Descrição')
    assert.equal(result.robots.index, true)
    assert.equal(result.alternates.canonical, origin + path)
    assert.equal(result.openGraph.url, result.alternates.canonical)
    assert.equal(result.openGraph.title, result.title)
    assert.equal(result.openGraph.description, result.description)
  }
})

test('histórico, variações de URL e exclusão explícita não ganham canônica', () => {
  process.env.FALA_SITE_ORIGIN = origin
  for (const path of [...historical, '/nova/', '/?id=1', '//outro.invalid/', '/sobre']) {
    const result = metadata(path, 'Título', 'Descrição', true)
    assert.equal(result.robots.index, false)
    assert.equal(result.alternates, undefined)
  }
  assert.equal(metadata('/', 'Título', 'Descrição', false).robots.index, false)
})
