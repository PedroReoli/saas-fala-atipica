const { chromium } = require('playwright')
const { mkdirSync, readFileSync, writeFileSync, realpathSync, statSync } = require('node:fs')
const { resolve, sep, join, extname } = require('node:path')
const { createHash, randomUUID } = require('node:crypto')

const [mode, output, app, dir] = process.argv.slice(2)
const origin = 'https://visual.example.invalid'
const apps = ['Kids', 'Tutors', 'Pro', 'Institution', 'Admin', 'site']
const sizes = [{ width: 390, height: 844 }, { width: 1280, height: 900 }]
const digest = buffer => createHash('sha256').update(buffer).digest('hex')

// Somente arquivos públicos de uma exportação local. Nunca encaminhar pedidos a uma API.
function routeStatic(root) {
  return async route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin || route.request().method() !== 'GET') return route.abort()
    let file
    try {
      const relative = decodeURIComponent(url.pathname.slice(1)) || 'index.html'
      if (relative.split(/[\\/]/).some(segment => segment.startsWith('.'))) return route.abort()
      file = realpathSync(join(root, relative))
      if (!file.startsWith(root + sep) || !statSync(file).isFile() ||
          !/^\.(html|js|css|woff2?|ttf|png|jpe?g|webp|avif|ico|svg|gif|json|txt)$/i.test(extname(file))) {
        return route.abort()
      }
    } catch {
      return route.abort()
    }
    return route.fulfill({ path: file })
  }
}

async function capture(browser, root, viewport) {
  const page = await browser.newPage({
    viewport, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light',
    locale: 'pt-BR', timezoneId: 'UTC', serviceWorkers: 'block',
  })
  try {
    const errors = []
    page.on('pageerror', e => errors.push(e.name))
    page.setDefaultTimeout(12000)
    await page.route('**/*', routeStatic(root))
    await page.routeWebSocket('**/*', socket => socket.close())
    await page.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'))
    await page.goto(origin)
    await page.locator(app === 'site' ? 'h1' : 'input[type=password]').first().waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(async image => {
        image.loading = 'eager'
        await image.decode()
      }))
      if (document.documentElement.scrollWidth > innerWidth + 1) throw Error('Tela com rolagem horizontal.')
    })
    const options = { animations: 'disabled', caret: 'hide', fullPage: true, timeout: 10000 }
    let image = await page.screenshot(options)
    for (let i = 0; i < 3; i++) {
      const next = await page.screenshot(options)
      if (errors.length) throw Error('Erro na página · ' + errors.join(', '))
      if (image.equals(next)) return image
      image = next
    }
    throw Error('Renderização instável. Confira as animações e os dados de entrada.')
  } finally {
    await page.close()
  }
}

async function main() {
  if (!['record', 'check'].includes(mode) || !apps.includes(app) || !output || !dir || process.argv.length !== 6)
    throw Error('Use node scripts/browser/visual.cjs record|check pasta-de-referência aplicativo pasta-do-build')
  const root = realpathSync(dir)
  const folder = resolve(output)
  if (folder === root || folder.startsWith(root + sep)) throw Error('Guarde as referências fora do build.')
  if (mode === 'record') mkdirSync(folder, { recursive: true, mode: 0o700 })
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const mismatches = []
    for (const viewport of sizes) {
      const name = app + '-' + viewport.width
      const file = join(folder, name + '.png')
      const image = await capture(browser, root, viewport)
      if (mode === 'record') {
        writeFileSync(file, image, { flag: 'wx', mode: 0o600 })
      } else if (!readFileSync(file).equals(image)) {
        const changed = join(folder, name + '-atual-' + randomUUID() + '.png')
        writeFileSync(changed, image, { flag: 'wx', mode: 0o600 })
        mismatches.push(changed)
      }
      console.log(mode, name, browser.version(), digest(image))
    }
    if (mismatches.length) throw Error('Diferenças visuais encontradas em ' + mismatches.join(', '))
  } finally {
    await browser.close()
  }
}
main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
