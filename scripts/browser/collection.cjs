const assert = require('node:assert/strict')
require('./harness.cjs')(async ({ page, login, click, button }) => {
  await login('kid-1')
  async function checkWidths() {
    for (const width of [320, 390, 960]) {
      await page.setViewportSize({ width, height: 844 })
      const fits = await page.evaluate(() =>
        [...document.querySelectorAll('[role=button]')].every(el => {
          const box = el.getBoundingClientRect()
          return box.left >= -1 && box.right <= innerWidth + 1
        }),
      )
      assert.ok(fits, 'Botão fora da tela em ' + width)
    }
  }
  await button('Meu álbum').waitFor()
  await checkWidths()
  await click('Área do responsável')
  await click('Silêncio')
  await click('Voltar')
  await button('Ligar som').waitFor()
  await click('Mapa de aventuras')
  await checkWidths()
  await page.context().setOffline(true)
  try {
    await click('Estação dos trens')
    await click('O coelho')
    await click('No bagageiro')
    await click('Outra história')
    await click('Trilha das pistas')
    for (const name of ['Gato', 'Bola', 'Flor', 'Livro', 'Uva']) {
      await click(name)
      await click(name === 'Uva' ? 'Voltar ao mapa' : 'Próxima pista')
    }
    await click('Voltar')
    await click('Meu álbum')
    await checkWidths()
    await page.getByText('2 folhas para trocar').waitFor()
    await click('Loja de molduras')
    await click('Cereja')
    await checkWidths()
    await click('Trocar por 2 folhas')
    await page.getByText('0 folhas para trocar').waitFor()
    await button('Cereja ✓').waitFor()
  } finally {
    await page.context().setOffline(false)
  }
  console.log('Kids álbum, troca, silêncio, aventura e pista offline em 320/390/960 OK')
})
