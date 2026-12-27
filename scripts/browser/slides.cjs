const assert = require('node:assert/strict')
const { mkdirSync, writeFileSync } = require('node:fs')
const { resolve, join } = require('node:path')
const { chromium } = require('playwright')
const { verify, publicRoutes } = require('../../Apps/site/scripts/verify-build.js')

// Usa apenas a exportação verificada. Nenhum servidor, conta ou domínio real.
async function run() {
  if (!process.argv[2]) throw Error('Informe a pasta da exportação do site.')
  const dir = resolve(process.argv[2])
  const output = process.argv[3] && resolve(process.argv[3])
  const { files } = verify(dir)
  const decks = publicRoutes.filter(route => route.startsWith('/apresentacoes/'))
  assert.equal(decks.length, 4)
  if (output) mkdirSync(output, { recursive: true })
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const origin = 'https://slides.invalid'
    const page = await browser.newPage({ reducedMotion: 'reduce', locale: 'pt-BR', serviceWorkers: 'block' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      const path = decodeURIComponent(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname)
      if (url.origin === origin && files.has(path)) return route.fulfill({ path: join(dir, path) })
      errors.push(path)
      return route.abort()
    })
    for (const path of decks) {
      const name = path.split('/')[2]
      await page.goto(origin + path)
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(Array.from(document.images, image => image.decode()))
      })
      const deck = page.locator('.deck')
      const active = page.locator('.pitch-slide:visible')
      const titles = new Set()
      await page.getByRole('button', { name: 'Tela cheia' }).waitFor()
      for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: width === 320 ? 640 : 900 })
        await deck.press('Home')
        for (let i = 1; i <= 7; i++) {
          await page.locator('progress[value="' + i + '"]').waitFor({ state: 'attached' })
          assert.equal(await active.count(), 1)
          titles.add(await active.locator('h1').innerText())
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + i + ' ' + width)
          if (i < 7) await deck.press('ArrowRight')
        }
        assert.equal(titles.size, 7)
        await active.locator('a.button').waitFor()
        await page.getByRole('button', { name: 'Rever' }).click()
        await page.getByRole('button', { name: 'Próximo' }).click()
        await page.waitForURL('**/#slide-2')
        await page.reload()
        await page.locator('progress[value="2"]').waitFor({ state: 'attached' })
      }
      await deck.press('Home')
      await page.getByRole('button', { name: 'Tela cheia' }).click()
      await page.getByRole('button', { name: 'Sair da tela cheia' }).click()
      await page.locator('.deck-stage').evaluate(stage => {
        const point = clientX => new Touch({ identifier: 1, target: stage, clientX, clientY: 120 })
        stage.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [point(210)] }))
        stage.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [point(40)] }))
      })
      await page.waitForURL('**/#slide-2')
      await deck.press('ArrowLeft')
      await page.waitForURL('**/#slide-1')
      if (output) {
        const pdf = await page.pdf({ width: '1280px', height: '720px', printBackground: true })
        const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []
        assert.equal(pages.length, 7, 'Quantidade de páginas em ' + name)
        writeFileSync(join(output, name + '.pdf'), pdf, { flag: 'wx' })
      }
      assert.deepEqual(errors, [])
      console.log(name, '· 7 slides · 3 larguras · teclado, botões e recarga', output ? '· PDF' : '')
    }
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
