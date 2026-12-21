const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME })
  try {
    for (const width of [320, 768, 1440]) {
      const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      await p.goto(
        require('node:url').pathToFileURL(
          require('node:path').resolve(__dirname, '../../.SPRINTS/evidencias/design/index.html'),
        ).href,
      )
      await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
      for (const profile of ['Kids', 'Tutors', 'Pro', 'Institution']) {
        await p.getByRole('button', { name: profile, exact: true }).click()
        const button = p.locator('article button').first()
        if (profile === 'Pro') await p.locator('textarea').fill('Exemplo')
        await button.focus()
        await p.keyboard.press('Enter')
        assert(await p.locator('[role=status]').innerText())
        for (const state of ['ready', 'empty', 'loading', 'offline', 'error', 'denied']) {
          await p.locator('#state').selectOption(state)
          assert(
            await p.evaluate(
              () =>
                document.documentElement.scrollWidth <= innerWidth &&
                [...document.images].every((i) => i.naturalWidth > 0),
            ),
          )
          if (state === 'offline' && profile === 'Pro')
            assert.equal(await p.locator('textarea').inputValue(), 'Exemplo')
          if (width === 320) {
            const issues = await p.evaluate(async () =>
              (
                await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
              ).violations.map((x) => x.id),
            )
            assert.deepEqual(issues, [], profile + ' ' + state + ' ' + issues)
          }
        }
        console.log('ok', width, profile)
      }
      await p.close()
    }
  } finally {
    await b.close()
  }
})()
