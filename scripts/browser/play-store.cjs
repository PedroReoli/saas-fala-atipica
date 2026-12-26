const { mkdirSync, writeFileSync } = require('node:fs')
const { join, resolve } = require('node:path')
const assert = require('node:assert/strict')
const { family } = require('./fixture.cjs')
const app = process.argv[3]
assert.ok(['Kids', 'Tutors'].includes(app), 'Use <build-web> Kids ou Tutors e uma pasta de saída nova')
assert.ok(process.argv[4])
const output = resolve(process.argv[4], app, 'previas-web')
mkdirSync(resolve(output, '..'), { recursive: true })
mkdirSync(output)

require('./harness.cjs')(async ({ page, login, click, password, button, db }) => {
  page.setDefaultTimeout(15000)
  const wait = text => page.getByText(text, { exact: true }).first().waitFor()
  async function shot(name) {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img => img.decode()))
      if (document.documentElement.scrollWidth > innerWidth) throw Error('Tela excede a largura')
      for (const el of document.querySelectorAll('*')) if (el.scrollTop) el.scrollTop = 0
    })
    await page.waitForTimeout(350)
    assert.equal(await page.locator('input[type=password]').count(), 0)
    const png = await page.screenshot({ animations:'disabled', scale:'device' })
    assert.equal(png[25], 2)
    assert.equal(png.readUInt32BE(16), 1080)
    assert.equal(png.readUInt32BE(20), 1920)
    writeFileSync(join(output, name + '.png'), png, { flag:'wx' })
    console.log(app, name)
  }
  if (app === 'Kids') {
    await login('kid-1')
    await button('Meu avatar').waitFor()
    if (await button('Já sei brincar').isVisible()) await click('Já sei brincar')
    await click('Meu avatar')
    for (const label of ['Companheiro', 'Coelho', 'Cor do amigo', 'Coral', 'Cabelo', 'Coques', 'Acessório', 'Óculos']) await click(label)
    await shot('02-avatar')
    await click('Usar meu avatar')
    await button('Meu álbum').waitFor()
    await shot('01-brincar')
    await click('Quero dizer')
    await shot('03-comunicacao')
    await click('Voltar')
    await click('Mapa de aventuras')
    await click('Estação dos trens')
    await button('O coelho').waitFor()
    await shot('04-aventura')
    await click('O coelho')
    await click('No bagageiro')
    await click('Outra história')
    await click('Trilha das pistas')
    await button('Gato').waitFor()
    await shot('05-pistas')
    await click('Gato')
    await click('Próxima pista')
  } else {
    // Apenas a base descartável do harness. Sem nomes, horários ou histórias reais.
    db.exec("UPDATE users SET name='Equipe Ipê' WHERE id='pro-1'; UPDATE children SET name='Sol' WHERE id='child-1'")
    const { pro } = await family(password)
    const kid = await require('./fixture.cjs').account('kid-1', password)
    for (const days of [1, 2, 2, 4, 4, 4, 6]) {
      await kid('/children/child-1/attempts', {
        requestId:require('node:crypto').randomUUID(), category:'animais', game:'palavras',
        correct:2, wrong:1, seconds:65, level:1, playedAt:new Date(Date.now()-days*86400000).toISOString(),
      })
    }
    await pro('/children/child-1/care-plan', {
      goal:'Encontrar três frutas', guidance:'Juntos, procurem a figura da banana.',
      game:'palavras', status:'active', version:0,
    })
    await login('tutor-1')
    await button('Ver progresso').waitFor()
    if (await button('Pular guia').isVisible()) await click('Pular guia')
    await shot('01-hoje')
    await click('Ver progresso')
    await wait('Brincadeiras da semana')
    await shot('02-progresso')
    await click('Agenda')
    await button('Próxima semana').waitFor()
    await shot('03-agenda')
    await click('Orientações')
    await wait('Encontrar três frutas')
    await shot('04-orientacoes')
    await click('Em casa')
    await wait('Nossa semana')
    await shot('05-em-casa')
  }
}, { viewport:{ width:432, height:768 }, deviceScaleFactor:2.5, reducedMotion:'reduce' })
