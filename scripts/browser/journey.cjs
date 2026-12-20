const assert = require('node:assert/strict')
const { once } = require('node:events')
const { resolve } = require('node:path')
const { createServer } = require('node:http')
const express = require('node:module').createRequire(require.resolve('../../Apps/api/server'))('express')
const host = '127.0.0.1'
const origin = (port) => 'http://' + host + ':' + port
async function serve(dir, port) {
  const app = express()
  app.use(express.static(resolve(dir)))
  const server = createServer(app)
  await once(server.listen(port, host), 'listening')
  return server
}
const action = (page, name) => page.getByRole('button', { name, exact: true }).click()
async function enter(browser, port, user, password) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(9000)
  await page.route('**/*', (route) =>
    [origin(port), origin(18309)].includes(new URL(route.request().url()).origin)
      ? route.continue()
      : route.abort(),
  )
  await page.goto(origin(port))
  await page
    .locator('input')
    .first()
    .fill(user + '@example.invalid')
  await page.locator('input[type=password]').fill(password)
  await action(page, 'Entrar')
  return page
}
async function accessibility(page, label) {
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR')
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const issues = await page.evaluate(async () => {
    const result = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
    return result.violations.map((item) => [item.id, item.nodes.length])
  })
  console.log(label, 'axe', JSON.stringify(issues))
  assert.deepEqual(issues, [], label)
}
require('./harness.cjs')(async ({ db, browser, page, login, password, click, button }) => {
  const servers = []
  try {
    servers.push(await serve(process.argv[3], 8082))
    servers.push(await serve(process.argv[4], 5173))
    const tutor = await enter(browser, 8082, 'tutor-1', password)
    await tutor.getByText(/Sem rodadas sincronizadas hoje/).waitFor()
    await login('kid-1')
    await button('Igual ou Diferente').waitFor()
    await accessibility(page, 'Kids')
    await click('Igual ou Diferente')
    await click('Igual')
    if (!(await button('Concluir').isVisible())) await click('Diferente')
    await click('Concluir')
    await button('Escolher outro jogo').waitFor()
    await tutor.getByText('1 rodada hoje', { exact: true }).waitFor()
    await accessibility(tutor, 'Tutors')
    await action(tutor, 'Mensagens')
    await tutor.getByLabel('Mensagem sobre Criança 1').fill('Brincamos hoje.')
    await action(tutor, 'Enviar mensagem')
    await tutor.getByText('Brincamos hoje.', { exact: true }).waitFor()
    const pro = await enter(browser, 5173, 'pro-1', password)
    await pro.getByRole('button', { name: 'Criança 1' }).waitFor()
    await accessibility(pro, 'Pro')
    await action(pro, 'Criança 1')
    await action(pro, 'Atividades')
    await pro.getByText(/Igual ou Diferente · nível 1/).waitFor()
    await action(tutor, 'Orientações')
    await tutor.getByText(/Os objetivos compartilhados/).waitFor()
    await action(pro, 'Plano')
    await pro.getByLabel('Objetivo').fill('Encontrar palavras na cozinha')
    await pro.getByLabel('Orientação para casa').fill('Escolham uma fruta juntos.')
    await pro.getByLabel('Jogo sugerido').selectOption('palavras')
    await pro.getByLabel('Situação').selectOption('active')
    await action(pro, 'Salvar e compartilhar')
    await tutor.getByText('Escolham uma fruta juntos.').waitFor()
    await click('Escolher outro jogo')
    await click('Área do responsável')
    await click('Sincronizar')
    await click('Voltar')
    await page.getByRole('button', { name: /Sugestão da equipe.*Palavras/ }).waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /Escolham uma fruta|Encontrar palavras/)
    await pro.getByLabel('Situação').selectOption('paused')
    await action(pro, 'Salvar em privado')
    await tutor.getByText(/Os objetivos compartilhados/).waitFor()
    assert.doesNotMatch(await tutor.locator('body').innerText(), /Escolham uma fruta/)
    await action(pro, 'Família')
    await pro.getByLabel('Responsável', { exact: true }).selectOption('tutor-1')
    await pro.getByText('Brincamos hoje.', { exact: true }).waitFor()
    db.exec("UPDATE auth_sessions SET created_at=1,expires_at=2 WHERE user_id='tutor-1'")
    await action(tutor, 'Atualizar')
    await tutor.getByText('Quem você acompanha?').waitFor()
    assert.doesNotMatch(await tutor.locator('body').innerText(), /Brincamos hoje|Criança 1/)
    console.log('Jornada OK · plano compartilhado, sugestão infantil, pausa, rodada pelo Socket.IO, mensagem, histórico profissional e expiração')
  } finally {
    for (const server of servers) {
      server.close()
      server.closeAllConnections()
    }
  }
})
