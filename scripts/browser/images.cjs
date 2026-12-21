const assert = require('node:assert/strict')

// React Native Web desenha a imagem como fundo com uma imagem auxiliar invisível.
module.exports = async function inspectImages(page, label, minimum = 1) {
  const selector = '.brand img, [data-testid="brand-logo"]'
  await page.locator(selector).first().waitFor({ state: 'visible' })
  const original = page.viewportSize()
  const widths = label === 'site' ? [original.width] : [320, 390, 1280]
  try {
    for (const width of widths) {
      if (width !== page.viewportSize().width) await page.setViewportSize({ ...original, width })
      const stats = await page.evaluate(async (selector) => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const images = Array.from(document.images)
        await Promise.all(
          images.map(async (img) => {
            img.loading = 'eager'
            await img.decode()
            if (!img.naturalWidth || !img.naturalHeight) throw Error('Imagem sem conteúdo')
          }),
        )
        const brand = document.querySelector(selector)
        const logo = brand.matches('img') ? brand : brand.querySelector('img')
        const box = brand.getBoundingClientRect()
        const wordmark = brand.closest('.brand')
        if (wordmark) {
          const range = document.createRange()
          for (const item of wordmark.childNodes)
            if (item.nodeType === Node.TEXT_NODE && item.textContent.trim()) {
              range.selectNodeContents(item)
              if (range.getClientRects().length > 1) throw Error('Marca dividida em várias linhas')
            }
          const badge = wordmark.querySelector('span')
          if (badge) {
            range.selectNodeContents(badge)
            if (range.getClientRects().length > 1) throw Error('Nome do módulo cortado')
          }
        }
        const painted =
          brand === logo ||
          [brand, ...brand.querySelectorAll('*')].some((el) =>
            getComputedStyle(el).backgroundImage.includes(logo.currentSrc),
          )
        return {
          count: images.length,
          size: [logo.naturalWidth, logo.naturalHeight],
          visible:
            painted &&
            brand.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
            box.width >= 24 &&
            Math.abs(box.width - box.height) < 1 &&
            box.left >= 0 &&
            box.right <= innerWidth + 1,
          dimensions: [box.left, box.width, box.height],
        }
      }, selector)
      assert.ok(stats.count >= minimum && stats.visible, label + ' ' + width + ' ' + JSON.stringify(stats))
      assert.deepEqual(stats.size, [500, 500])
      if (process.env.FALA_CAPTURE_DIR && label !== 'site') {
        const { join } = require('node:path')
        await page.screenshot({ path: join(process.env.FALA_CAPTURE_DIR, label + '-' + width + '.png') })
      }
    }
  } finally {
    if (page.viewportSize().width !== original.width) await page.setViewportSize(original)
  }
}

module.exports.assets = async function assets(page, dir, base) {
  const { readdirSync } = require('node:fs')
  const { sep } = require('node:path')
  const files = readdirSync(dir, { recursive: true }).filter((file) =>
    /\.(png|jpe?g|gif|svg|ico|webp|avif)$/i.test(file),
  )
  const urls = files.map((file) => base + '/' + file.split(sep).map(encodeURIComponent).join('/'))
  assert.ok(urls.length)
  await page.evaluate(async (urls) => {
    for (const url of urls) {
      const image = new Image()
      image.src = url.endsWith('.ico') ? url + '?check=icon' : url
      try {
        await image.decode()
      } catch {
        throw Error('Falha na imagem ' + url)
      }
      if (!image.naturalWidth || !image.naturalHeight) throw Error('Imagem vazia ' + url)
    }
  }, urls)
  console.log('Imagens verificadas', files.length)
}
