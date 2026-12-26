const { chromium } = require('playwright')
const { createService } = require('../../Apps/api/server')
const { openDatabase } = require('../../Apps/api/src/core/db')
const { seed } = require('../../Apps/api/src/seed')
const express = require('node:module').createRequire(require.resolve('../../Apps/api/server'))('express')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const http = require('node:http')
const path = require('node:path')
async function run(check, display) {
  if (!process.argv[2]) throw Error('Informe a pasta do build web com API em 127.0.0.1:18309/api.')
  const dir = path.resolve(process.argv[2])
  const db = openDatabase(':memory:')
  const password = randomUUID()
  const app = express()
  app.use(express.static(dir))
  app.use((req, res) => res.sendFile(path.join(dir, 'index.html')))
  const web = http.createServer(app)
  const api = createService(db)
  let browser
  try {
    await seed(db, password)
    for (const [server, port] of [
      [api.server, 18309],
      [web, 8081],
    ])
      await once(server.listen(port, '127.0.0.1'), 'listening')
    browser = await chromium.launch({ executablePath: process.env.CHROME })
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'pt-BR', ...display })
    page.setDefaultTimeout(6500)
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 240))
    })
    await page.route('**/*', (route) =>
      ['http://127.0.0.1:8081', 'http://127.0.0.1:18309'].includes(new URL(route.request().url()).origin)
        ? route.continue()
        : route.abort(),
    )
    const button = (name) => page.getByRole('button', { name, exact: true })
    const click = (name) => button(name).click()
    async function login(account) {
      await page.goto('http://127.0.0.1:8081')
      await require('./images.cjs')(page, account + '-login')
      await page
        .locator('input')
        .first()
        .fill(account + '@example.invalid')
      await page.locator('input[type=password]').fill(password)
      await click('Entrar')
    }
    try {
      await check({
        page,
        db,
        password,
        button,
        click,
        login,
        browser,
        capture: async () => {
          if (process.argv[3]) await page.screenshot({ path: process.argv[3] })
        },
      })
      await require('./images.cjs').assets(page, dir, 'http://127.0.0.1:8081')
      if (errors.length) throw Error('Erro de execução na página.')
    } catch (error) {
      console.error((await page.locator('body').innerText()).slice(0, 500))
      throw error
    }
  } finally {
    await browser?.close()
    web.close()
    await api.io.close()
    db.close()
  }
}
module.exports = (check, display) =>
  run(check, display).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
