const assert = require('node:assert/strict')
const { once } = require('node:events')
const { mkdirSync, readFileSync } = require('node:fs')
const { createServer } = require('node:http')
const { extname, join, resolve } = require('node:path')
const { chromium } = require('playwright')
const { routes, publicRoutes, verify } = require('../../Apps/site/scripts/verify-build.js')

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.txt': 'text/plain',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}
const missing = '/pagina-inexistente-no-teste/'

function serve(root, files) {
  // Servir apenas arquivos verificados da exportação. Um caminho desconhecido nunca recebe a home.
  return createServer((req, res) => {
    let path
    try {
      path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname)
    } catch {
      return res.writeHead(400).end()
    }
    if (req.method !== 'GET') return res.writeHead(405).end()
    if (path.endsWith('/')) path += 'index.html'
    const exists = files.has(path)
    if (!exists) path = '/404.html'
    const content = readFileSync(join(root, path))
    res.writeHead(exists ? 200 : 404, {
      'Content-Type': types[extname(path)] ?? 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': 'no-store',
    })
    res.end(content)
  })
}

async function metrics(page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const [navigation] = performance.getEntriesByType('navigation')
    const resources = performance.getEntriesByType('resource')
    return {
      htmlBytes: navigation.encodedBodySize,
      initialBytes: [navigation, ...resources].reduce((total, entry) => total + entry.encodedBodySize, 0),
      resources: resources.length,
      loadMs: Math.round(navigation.loadEventEnd),
      firstContentfulPaintMs:
        Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime) || null,
    }
  })
}

async function inspect(page, route, width) {
  const label = width + ' ' + route
  await require('./images.cjs')(page, 'site')
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager'
    await Promise.all(Array.from(document.images, (image) => image.decode()))
  })
  const data = await page.evaluate(() => {
    const heading = document.querySelector('h1')
    const rect = heading?.getBoundingClientRect()
    const covered =
      rect &&
      rect.top < innerHeight &&
      rect.bottom > 0 &&
      document
        .elementFromPoint(rect.left + rect.width / 2, Math.min(innerHeight - 1, rect.top + 2))
        ?.closest('header,nav') != null
    return {
      lang: document.documentElement.lang,
      title: document.title.trim(),
      description: document.querySelector('meta[name="description"]')?.content.trim(),
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      running: document
        .getAnimations()
        .filter((item) => item.playState === 'running' && item.effect?.getComputedTiming().endTime > 100)
        .length,
      overflow: document.documentElement.scrollWidth - innerWidth,
      headings: document.querySelectorAll('h1').length,
      covered,
      body: document.body.innerText,
      links: Array.from(document.links, (a) => a.getAttribute('href')),
      ids: Array.from(document.querySelectorAll('[id]'), (node) => node.id),
      forms: document.forms.length,
      images: [...document.images].filter((img) => img.naturalWidth > 0).length,
    }
  })
  assert.equal(data.lang.toLowerCase(), 'pt-br', label + ' idioma')
  assert(data.title && data.description, label + ' título ou descrição ausente')
  assert(data.reduced && data.running === 0, label + ' movimento reduzido')
  assert(data.overflow <= 0, label + ' transborda ' + data.overflow + ' px')
  assert.equal(data.headings, 1, label + ' título principal')
  assert(!data.covered, label + ' cabeçalho encobre o título')
  assert.equal(data.forms, 0, label + ' formulário inesperado')
  const restricted =
    /\d+(?:[.,]\d+)?\s*%|eficácia comprovada|cura garantida|resultados? garantidos?|respostas individuais dos participantes|carimbo de data\/hora/i
  assert(!restricted.test(data.body), label + ' revisar alegações ou dados de pesquisa')
  if (route === '/') assert(data.images > 0, label + ' sem imagens')
  if (!publicRoutes.includes(route)) assert(data.links.length, label + ' sem rota de retorno')
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const issues = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
    return result.violations.map((issue) => [issue.id, issue.nodes.map((node) => node.target)])
  })
  assert.deepEqual(issues, [], label + ' axe ' + JSON.stringify(issues))
  return data
}

const references = require('../../Apps/site/src/references.json')
const pressArticles = [
  'https://www.unifoa.edu.br/noticias/egresso-plataforma-apoiar-criancas-fala/',
  'https://www.correiodamanha.com.br/sul-fluminense/educacao/2026/07/303632-egresso-do-unifoa-cria-plataforma-de-auxilio-infantil.html',
]

function validateLinks(pages, base, origin, files) {
  const science = pages.get('/ciencia/')
  for (const { id, url } of references) {
    assert.equal(science.ids.filter(value => value === id).length, 1, 'ID bibliográfico ' + id)
    assert(science.links.includes(url), 'Fonte ausente ' + id)
  }
  const project = pages.get('/sobre/')
  for (const article of pressArticles) assert(project.links.includes(article), 'Matéria ausente')
  assert.match(project.body, /TCC/)
  for (const [path, topic] of [['/confianca/', 'Privacidade no FalaAtípica'], ['/colaboradores/', 'Colaboração com o FalaAtípica'], ['/profissionais/', 'Licença FalaAtípica PRO'], ['/patrocinio/', 'Patrocínio do FalaAtípica'], ['/parcerias/', 'Piloto do FalaAtípica'], ['/privacidade/', 'Privacidade no FalaAtípica']]) {
    const draft = pages.get(path).links.find(link => link.startsWith('mailto:'))
    const url = new URL(draft)
    assert.equal(url.pathname, 'pedrosousa2160@gmail.com')
    assert.equal(url.searchParams.get('subject'), topic)
    assert.match(url.searchParams.get('body'), /Olá, Pedro/)
  }
  assert(pages.get('/').links.includes('/profissionais/'))
  assert.match(pages.get('/profissionais/').body, /cinco profissionais/i)
  for (const [route, page] of pages) {
    for (const href of page.links) {
      assert(href && href !== '#', route + ' link sem destino')
      const url = new URL(href, base + route)
      if (url.protocol === 'mailto:') {
        assert.match(decodeURIComponent(url.pathname), /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/)
        assert(!/%0[ad]/i.test(url.pathname), 'Destinatário inválido')
        continue
      }
      if (route.startsWith('/apresentacoes/') && [
        'https://doi.org/10.47385/tudoeciencia.2519.2025',
        'https://mhealth.jmir.org/2025/1/e59992',
        'https://pubmed.ncbi.nlm.nih.gov/39666897/',
      ].includes(href)) continue
      if (route === '/ciencia/' && references.some(source => source.url === href)) continue
      if (route === '/pesquisa/' && [...pressArticles,
        'https://conferencias.unifoa.edu.br/tc/article/download/2519/2147/5471',
        'https://doi.org/10.47385/tudoeciencia.2519.2025',
      ].includes(href)) continue
      if (route === '/sobre/' && pressArticles.includes(href)) continue
      assert(url.origin === base || url.origin === origin, route + ' destino externo sem validação')
      if (files.has(url.pathname) && /\.(png|webp|jpe?g|avif|svg)$/i.test(url.pathname)) continue
      const destination = pages.get(url.pathname)
      assert(destination, route + ' link sem rota ' + url.pathname)
      if (url.hash)
        assert(
          destination.ids.includes(decodeURIComponent(url.hash.slice(1))),
          route + ' âncora ausente ' + url.hash,
        )
    }
  }
}

async function mobile(page, base, width) {
  await page.setViewportSize({ width, height: width === 320 ? 568 : 844 })
  await page.goto(base + '/')
  const dock = page.locator('.mobile-dock')
  await dock.waitFor()
  await page.locator('.meadow img').evaluate((img) => img.decode())
  const check = await page.evaluate(
    () =>
      document.querySelector('.pocket').getBoundingClientRect().bottom <=
      document.querySelector('.mobile-dock').getBoundingClientRect().top,
  )
  assert.ok(check, 'O menu cobre a demonstração.')
  if (process.env.FALA_CAPTURE_DIR)
    await page.screenshot({ path: join(process.env.FALA_CAPTURE_DIR, 'inicio-' + width + '.png') })
  await page.locator('.syllables button').first().click()
  await page.getByText(/Quase!/).waitFor()
  for (const [picture, syllable] of [
    ['gato', 'TO'],
    ['bola', 'LA'],
    ['banana', 'NA'],
  ]) {
    await page.getByAltText('Figura de ' + picture).evaluate((img) => img.decode())
    await page.locator('.syllables button').filter({ hasText: syllable }).click()
    await page.getByText('Isso! Você formou ' + picture + '.').waitFor()
    await page.locator('.again').click()
  }
  await page.getByAltText('Figura de gato').waitFor()
  await dock.getByText('Apps', { exact: true }).click()
  await page.waitForURL(base + '/aplicacoes/')
  for (const id of ['pro', 'tutors', 'institution', 'kids']) {
    await page.locator('.anchors a[href="#' + id + '"]').click()
    await page.locator('#' + id).waitFor()
    assert.equal(await page.locator('.product:visible').count(), 1)
    if (process.env.FALA_CAPTURE_DIR && id === 'tutors')
      await page.screenshot({ path: join(process.env.FALA_CAPTURE_DIR, 'perfis-' + width + '.png') })
  }
  await dock.getByText('Contato').click()
  await page.waitForURL(/#contato$/)
  await page.waitForFunction(
    () =>
      document.querySelector('.address a').getBoundingClientRect().bottom <=
      document.querySelector('.mobile-dock').getBoundingClientRect().top,
  )
  await page.setViewportSize({ width, height: 900 })
  console.log('Mobile OK', width, 'três palavras, repetição, quatro perfis e contato')
}

async function keyboard(page, base) {
  await page.goto(base + '/')
  let contact = false
  let navigation
  const count = await page.locator('a,button,summary,[tabindex]').count()
  for (let index = 0; index < count + 2; index++) {
    await page.keyboard.press('Tab')
    const href = await page.evaluate(() => document.activeElement?.getAttribute('href'))
    if (href?.startsWith('mailto:')) contact = true
    if (href && publicRoutes.slice(1).includes(href)) navigation = href
    if (contact && navigation) break
  }
  assert(contact, 'Contato mailto não alcançável por Tab')
  assert(navigation, 'Nenhuma página principal alcançável por Tab')
  const link = page.locator('a[href="' + navigation + '"]:visible').first()
  await link.focus()
  await page.keyboard.press('Enter')
  await page.waitForURL((url) => url.pathname === navigation)
  await page.locator('h1').waitFor()
}

async function run() {
  if (!process.argv[2]) throw Error('Informe o diretório out ou payload do site.')
  const root = resolve(process.argv[2])
  const captures = process.argv[3] && resolve(process.argv[3])
  const { files, bytes, origin } = verify(root)
  if (captures) mkdirSync(captures, { recursive: true })
  console.log('Exportação', { bytes, files: files.size })
  const server = serve(root, files)
  let browser
  try {
    await once(server.listen(0, '127.0.0.1'), 'listening')
    const base = 'http://127.0.0.1:' + server.address().port
    browser = await chromium.launch({ executablePath: process.env.CHROME })
    console.log('Chromium', browser.version())
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
        locale: 'pt-BR',
        serviceWorkers: 'block',
      })
      page.setDefaultTimeout(10000)
      const errors = []
      const pages = new Map()
      await page.context().route('**/*', (route) => {
        const request = route.request()
        if (new URL(request.url()).origin === base && request.method() === 'GET') return route.continue()
        errors.push('Requisição externa ou escrita bloqueada')
        return route.abort()
      })
      await page.context().routeWebSocket('**/*', (socket) => {
        errors.push('WebSocket inesperado')
        return socket.close()
      })
      page.on('pageerror', (error) => errors.push(error.message.slice(0, 150)))
      page.on('console', (message) => {
        if (message.type() === 'error' && message.location().url !== base + missing)
          errors.push(message.text().slice(0, 150))
      })
      page.on('response', (response) => {
        if (!response.ok() && response.url() !== base + missing)
          errors.push(response.status() + ' ' + new URL(response.url()).pathname)
      })
      for (const path of routes) {
        const response = await page.goto(base + path)
        assert.equal(response.status(), 200, 'Abertura direta ' + path)
        if (path === '/') console.log('Home', width, await metrics(page))
        const data = await inspect(page, path, width)
        pages.set(path, data)
        if (path === '/' && width === 320) await require('./images.cjs').assets(page, root, base)
        if (path === '/' && process.env.FALA_CAPTURE_DIR)
          await page.screenshot({ path: join(process.env.FALA_CAPTURE_DIR, 'site-' + width + '.png') })
        if (captures && publicRoutes.includes(path)) {
          const name = path === '/' ? 'inicio' : path.split('/').filter(Boolean).join('-')
          await page.screenshot({ path: join(captures, name + '-' + width + '.png'), fullPage: true })
        }
        if (path === '/jogos/') {
          const game = page.locator('article#igual-diferente')
          const choose = name => game.getByRole('button', { name, exact: true }).click()
          await choose('Igual')
          assert.doesNotMatch(await game.getByRole('status').innerText(), /^Isso!/)
          await choose('Diferente')
          assert.match(await game.getByRole('status').innerText(), /^Isso!/)
          await choose('Recomeçar')
          assert(await game.getByRole('button', { name: 'Igual', exact: true }).isEnabled())
        }
        assert.equal((await page.reload()).status(), 200, 'Recarga ' + path)
        assert.equal(await page.title(), data.title)
        assert.deepEqual(errors, [], width + ' ' + path + ' ' + errors.join(', '))
      }
      validateLinks(pages, base, origin, files)
      if (width <= 390) await mobile(page, base, width)
      await keyboard(page, base)
      assert.equal((await page.goto(base + missing)).status(), 404)
      assert.notEqual(await page.title(), pages.get('/').title, '404 exibe o título da página inicial')
      assert.deepEqual(errors, [])
      console.log('ok', width, routes.length, 'rotas, recargas, axe, links, teclado e 404')
      await page.close()
    }
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
