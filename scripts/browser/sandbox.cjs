const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { withSandbox } = require('../../Apps/api/sandbox/fixture')

withSandbox({}, async (base) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === base) return route.continue()
      errors.push('Requisição externa')
      return route.abort()
    })
    await page.goto(base + '/api/docs/')
    async function use(id, label) {
      await page.locator('#profile').selectOption(id)
      await page.locator('#login').click()
      await page.getByText('Perfil ativo · ' + label, { exact: false }).waitFor()
    }
    await use('pro-1', 'Profissional 1')
    const op = page.locator('.opblock-post').filter({ hasText: 'Cadastrar uma criança' })
    await op.locator('.opblock-summary').click()
    await op.getByText('Try it out').click()
    async function execute(status) {
      const written = page.waitForResponse(
        (r) => r.url() === base + '/api/v1/children' && r.request().method() === 'POST',
      )
      await op.getByText('Execute', { exact: true }).click()
      assert.equal((await written).status(), status)
    }
    await execute(200)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await use('tutor-1', 'Responsável 1')
    await execute(403)
    await page.locator('#clear').click()
    await execute(401)
    page.once('dialog', (dialog) => dialog.accept())
    const navigation = page.waitForEvent('load')
    await page.locator('#reset').click()
    await navigation
    await page.getByText(/Sem perfil ativo/).waitFor()
    await page.setViewportSize({ width: 1440, height: 900 })
    await use('admin', 'Administrador')
    assert.deepEqual(errors, [])
    console.log('Sandbox Swagger OK · gravação, troca de perfil, negação, remoção, reset e Admin')
  } finally {
    await browser.close()
  }
}).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
