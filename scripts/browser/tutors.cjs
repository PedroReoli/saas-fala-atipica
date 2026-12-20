const assert = require('node:assert/strict')
const { family } = require('./fixture.cjs')
require('./harness.cjs')(async ({ page, db, password, click, login, capture }) => {
  const { pro, future } = await family(password)
  db.exec("INSERT INTO links(user_id,child_id) VALUES ('tutor-1','child-2')")
  let release, ready
  const pending = new Promise((resolve) => {
    release = resolve
  })
  const delayed = new Promise((resolve) => {
    ready = resolve
  })
  await page.route(
    '**/child-1/attempts?*',
    async (route) => {
      const response = await route.fetch()
      ready()
      await pending
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await login('tutor-1')
  await Promise.race([
    delayed,
    page.waitForTimeout(5000).then(() => {
      throw Error('Sem requisição de histórico')
    }),
  ])
  await click('Trocar criança')
  assert.equal(await page.getByText('Cadastrar criança').count(), 0)
  await require('./fixture.cjs').account('tutor-1', password)
  await click('Minha privacidade')
  await click('Conferir minha conta e sessões')
  await page.getByText(/Sessões ativas no servidor · [2-9]/).waitFor()
  await click('Sair de outras sessões')
  await click('Confirmar encerramento')
  await page.getByText('Sessões ativas no servidor · 1', { exact: true }).waitFor()
  await click('Ocultar meus dados')
  await click('Acesso aos meus dados')
  await click('Confirmar pedido')
  await page.getByText(/Acesso aos meus dados · Recebido/).waitFor()
  await click('Fechar privacidade')
  await click('Criança 2')
  await page.getByRole('button', { name: 'Progresso', exact: true }).waitFor()
  release()
  await click('Progresso')
  await page.getByText(/O histórico começa/).waitFor()
  assert.doesNotMatch(await page.locator('body').innerText(), /Palavras|Escolham um livro|Primeira rodada/)
  await click('Trocar criança')
  await click('Criança 1')
  await page
    .getByText(/Escolham um livro/)
    .first()
    .waitFor()
  await page.getByText(/Que palavra do jogo/).waitFor()
  await require('./images.cjs')(page, 'tutors', 1)
  await capture()
  await click('Ver progresso')
  await page.getByText('Brincadeiras da semana').waitFor()
  await page.getByText('1 rodada · 1 min 9 s').waitFor()
  await click('Agenda')
  await page
    .getByRole('button', { name: /Confirmar/ })
    .first()
    .click()
  await page.getByText('Presença confirmada.', { exact: true }).first().waitFor()
  const row = await pro('/children/child-1/appointments/' + future.id)
  assert.equal(row.confirmed, true)
  await pro('/children/child-1/care-plan', {
    goal: 'Encontrar três frutas', guidance: 'Juntos, procurem a figura da banana.',
    game: 'palavras', status: 'active', version: 0,
  })
  await click('Orientações')
  await page.getByText('Plano da equipe', { exact: true }).waitFor()
  await page.getByText('Encontrar três frutas', { exact: true }).waitFor()
  await page.getByText('Juntos, procurem a figura da banana.', { exact: true }).waitFor()
  await page
    .getByText(/Lemos uma história/)
    .first()
    .waitFor()
  assert.doesNotMatch(await page.locator('body').innerText(), /Resumo reservado/)
  await click('Mensagens')
  await page.getByLabel('Mensagem sobre Criança 1').fill('Podemos repetir a leitura?')
  await click('Enviar mensagem')
  await page.getByText('Podemos repetir a leitura?', {exact:true}).waitFor()
  const chat=await pro('/children/child-1/messages')
  assert.equal(chat.items.length,1)
  assert.equal(chat.items[0].text,'Podemos repetir a leitura?')
  await page.waitForLoadState('networkidle')
  db.exec("UPDATE links SET revoked_at=CURRENT_TIMESTAMP WHERE user_id='tutor-1' AND child_id='child-1'")
  // A atualização automática também pode remover o botão durante o clique.
  const chooser = page.getByText('Quem você acompanha?')
  await Promise.race([click('Atualizar'), chooser.waitFor()])
  await chooser.waitFor()
  assert.doesNotMatch(await page.locator('body').innerText(), /Criança 1|Lemos uma história/)
  db.exec("UPDATE pro_licenses SET status='suspended', expires_at=NULL WHERE pro_id='pro-2'")
  await login('tutor-1')
  await chooser.waitFor()
  await click('Trocar ou recuperar profissional')
  await click('Substituir Perfil pro-2 · indisponível')
  await page.getByLabel('E-mail do novo profissional').fill('pro-1@example.invalid')
  await click('Revisar troca')
  await click('Autorizo a troca e quero gerar o código')
  const code = await page.getByText(/^[\w-]{43}$/).innerText()
  await pro('/invitations/accept', { code })
  await click('Fechar e atualizar perfis')
  await click('Criança 2')
  await page.getByText(/Sem rodadas sincronizadas hoje/).waitFor()
  console.log('Tutors OK · transferência, privacidade, plano, troca, atraso, confirmação consultada pelo Pro, relatório privado e revogação')
})
