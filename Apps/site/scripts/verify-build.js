/* eslint-disable @typescript-eslint/no-require-imports -- CLI CommonJS compartilhada com o teste de navegador. */
const assert = require('node:assert/strict')
const { lstatSync, readdirSync, readFileSync } = require('node:fs')
const { basename, join, relative, resolve } = require('node:path')

const routes = [
  '/',
  '/aplicacoes/',
  '/sobre/',
  '/parcerias/', '/profissionais/', '/patrocinio/', '/privacidade/', '/apresentacoes/projeto/', '/apresentacoes/familias/', '/apresentacoes/instituicoes/', '/apresentacoes/psicologos/', '/ciencia/', '/jogos/', '/pesquisa/', '/confianca/', '/colaboradores/',
  '/doacao/',
  '/apresentacao/',
  '/timeline/',
  '/usabilidade/',
  '/usabilidade/analise/',
]

const publicRoutes = routes.slice(0, routes.indexOf('/doacao/'))

function verify(directory) {
  const configured = process.env.FALA_SITE_ORIGIN?.trim()
  let origin
  if (configured && /^https:\/\/[^/?#@\\\s]+\/?$/i.test(configured)) {
    try {
      origin = new URL(configured).origin
    } catch {
      origin = undefined
    }
  }
  const root = resolve(directory)
  assert(
    lstatSync(root, { throwIfNoEntry: false })?.isDirectory(),
    'Exportação ausente. Execute npm run build.',
  )
  const files = new Set()
  let bytes = 0
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(root, path).replaceAll('\\', '/')
    assert(entry.isFile(), 'Link ou arquivo especial na exportação.')
    assert(
      !/^\.env(?:\.|$)|\.(log|pem|key|sqlite|xlsx?|csv|tsv|sql|py|bat)$/i.test(basename(name)),
      'Arquivo operacional ou de pesquisa na saída.',
    )
    const size = lstatSync(path).size
    if (/\.(html|js|css|png|webp|jpe?g|avif|svg)$/i.test(name)) assert(size, 'Arquivo vazio em ' + name)
    files.add('/' + name)
    bytes += size
  }
  assert(
    [...files].some((name) => /^\/_next\/static\/chunks\/.+\.js$/.test(name)),
    'Chunks do Next ausentes.',
  )
  for (const route of [...routes, '/404.html']) {
    const file = route.endsWith('/') ? route + 'index.html' : route
    assert(files.has(file), 'Rota ausente na exportação: ' + route)
    const html = readFileSync(join(root, file), 'utf8')
    assert.match(html, /<html\b[^>]*\blang=["']pt-BR["']/i, 'Idioma inválido em ' + route)
    assert.match(html, /<title>[^<]*\S[^<]*<\/title>/i, 'Título ausente em ' + route)
    const indexable = origin && publicRoutes.includes(route)
    const robots = html.match(/<meta\b(?=[^>]*name=["']robots["'])[^>]*>/gi)?.join(' ') ?? ''
    if (indexable) {
      assert.match(robots, /\bindex\b/i, 'Falta diretiva index em ' + route)
      assert.doesNotMatch(robots, /\bnoindex\b/i, 'Há diretivas conflitantes em ' + route)
      const canonical = html.match(/<link\b(?=[^>]*rel=["']canonical["'])[^>]*>/i)?.[0]
      assert(canonical?.includes('href="' + origin + route + '"'), 'Canônica inválida em ' + route)
    } else {
      assert.match(robots, /\bnoindex\b/i, 'Falta noindex em ' + route)
    }
    for (const [, source] of html.matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="(\/[^"]+)"/gi)) {
      const path = decodeURIComponent(source.split(/[?#]/)[0])
      assert(files.has(path), 'Recurso local ausente em ' + route + ' (' + path + ')')
    }
  }
  return { files, bytes, origin }
}

module.exports = { routes, publicRoutes, verify }

if (require.main === module) {
  try {
    const { files, bytes } = verify(process.argv[2] || join(__dirname, '..', 'out'))
    console.log(
      `Exportação local verificada · ${routes.length} rotas e página 404 · ${files.size} arquivos · ${bytes} bytes`,
    )
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
