// Origem HTTPS inteiramente interceptada, sem servidor ou tráfego externo.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { readFileSync } = require('node:fs')
const { stripTypeScriptTypes } = require('node:module')

async function run() {
  const source = stripTypeScriptTypes(
    readFileSync(require.resolve('../../Apps/Kids/src/sync/webQueue.ts'), 'utf8'),
  )
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    const context = await browser.newContext()
    await context.route('**/*', (route) =>
      route.request().url().endsWith('/queue.js')
        ? route.fulfill({ contentType: 'text/javascript', body: source })
        : route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Fila</title>' }),
    )
    const pages = await Promise.all([context.newPage(), context.newPage()])
    await Promise.all(pages.map((page) => page.goto('https://fila.invalid/')))
    const [a, b] = pages
    const sealed = await Promise.all(
      pages.map((page) =>
        page.evaluate(async () => {
          const { webCipher, webQueueKey } = await import('/queue.js')
          return webCipher.seal(await webQueueKey(), 'fa:kids:demo', 'rodada')
        }),
      ),
    )
    for (const page of pages) {
      const results = await page.evaluate(async (values) => {
        const { webCipher, webQueueKey } = await import('/queue.js')
        const key = await webQueueKey()
        return Promise.all(values.map((value) => webCipher.open(key, 'fa:kids:demo', value)))
      }, sealed)
      assert.deepEqual(results, ['rodada', 'rodada'])
    }
    await a.evaluate(async (value) => {
      localStorage.setItem('fa:kids:demo', 'sealed.1.' + value)
      await new Promise((resolve, reject) => {
        const req = indexedDB.deleteDatabase('fala.kids.queue.v1')
        req.onsuccess = () => resolve()
        req.onerror = req.onblocked = reject
      })
    }, sealed[0])
    await assert.rejects(
      b.evaluate(async () => (await import('/queue.js')).webQueueKey()),
      /Chave da fila/,
    )
    assert.equal(await b.evaluate(() => localStorage.getItem('fa:kids:demo')), 'sealed.1.' + sealed[0])
    console.log('Fila web OK · inicialização em duas abas e perda de chave')
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
