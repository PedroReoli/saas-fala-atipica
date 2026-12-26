const assert = require('node:assert/strict')
require('./harness.cjs')(async ({ page, db, button, click, login, capture, password }) => {
  let phase = 'offline'
  const sent = []
  const count = () => db.prepare('SELECT COUNT(*) n FROM attempts').get().n
  await page.route('**/attempts', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST') return route.fallback()
    sent.push(request.postDataJSON().requestId)
    if (phase === 'offline') return route.abort()
    if (phase === 'lost') {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      return route.abort()
    }
    return route.fallback()
  })
  const tutor = await require('./fixture.cjs').account('tutor-1', password)
  await tutor('/children/child-1/links/kid-1', undefined, 'DELETE')
  const { code } = await tutor('/children/child-1/invitations', {
    email: 'kid-1@example.invalid',
    role: 'kid',
  })
  await login('kid-1')
  await page.getByText(/Peça ao responsável o convite/).waitFor()
  await click('Primeiro acesso com convite')
  await page.getByLabel('Código do Tutors').fill(code)
  await click('Aceitar convite e entrar')
  await page.getByText('Testes · use dados fictícios').waitFor()
  await click('Continuar o guia')
  await click('Já sei brincar')
  await click('Ver como brincar')
  await click('Continuar o guia')
  await click('Continuar o guia')
  await click('Vamos lá')
  await button('Igual ou Diferente').waitFor()
  await page.waitForFunction(() => [...document.images].every((i) => i.complete))
  await require('./images.cjs')(page, 'kids', 12)
  await capture()
  await click('Igual ou Diferente')
  await click('Pausar')
  await click('Brincar em dupla sem tela')
  await page.getByText(/Encontrem duas coisas/).waitFor()
  await click('Outra ideia')
  await page.getByText(/Uma pessoa faz uma pose/).waitFor()
  await click('Continuar')
  await click('Igual')
  if (!(await button('Concluir').isVisible())) await click('Diferente')
  await click('Concluir')
  await click('Brincar em dupla sem tela')
  await page.getByText(/Encontrem duas coisas/).waitFor()
  await click('Outra ideia')
  await page.getByText(/Uma pessoa faz uma pose/).waitFor()
  await click('Escolher outro jogo')
  await page.getByText(/enviar depois: 1/).waitFor()
  await click('Área do responsável')
  await page.getByText(/Sem conexão com o serviço/).waitFor()
  assert.equal(count(), 0)
  const pending = () => page.evaluate(() => Object.keys(localStorage)
    .filter(key => key.startsWith('fa:kids:')).map(key => localStorage.getItem(key)))
  const encrypted = await pending()
  assert.equal(encrypted.length, 1)
  assert.match(encrypted[0], /^sealed\.1\.[a-zA-Z0-9+/]+=*$/)
  assert.doesNotMatch(encrypted[0], /igual-diferente|playedAt|correct/)
  const protectedKey = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open('fala.kids.queue.v1')
      open.onsuccess = () => resolve(open.result)
      open.onerror = reject
    })
    const key = await new Promise((resolve, reject) => {
      const read = db.transaction('keys').objectStore('keys').get('aes-gcm')
      read.onsuccess = () => resolve(read.result)
      read.onerror = reject
    })
    db.close()
    return [key.algorithm.name, key.algorithm.length, key.extractable]
  })
  assert.deepEqual(protectedKey, ['AES-GCM', 256, false])
  await click('Sair da conta')
  await page.locator('input').first().fill('kid-2@example.invalid')
  await page.locator('input[type=password]').fill(password)
  await click('Entrar')
  await click('Área do responsável')
  await page.getByText('Rodadas confirmadas: 0').waitFor()
  await page.getByText(/A enviar neste aparelho: 0/).waitFor()
  await click('Sair da conta')
  await button('Entrar').waitFor()
  await page.reload()
  await button('Entrar').waitFor()
  assert.deepEqual(await pending(), encrypted)
  phase = 'lost'
  await login('kid-1')
  await click('Área do responsável')
  await page.getByText(/Sem conexão com o serviço/).waitFor()
  await page.getByText(/A enviar neste aparelho: 1/).waitFor()
  assert.equal(count(), 1)
  const saved = db.prepare('SELECT child_id, request_id FROM attempts').get()
  assert.equal(saved.child_id, 'child-1')
  phase = 'online'
  await click('Sincronizar')
  await page.getByText('Rodadas confirmadas: 1').waitFor()
  await page.getByText(/A enviar neste aparelho: 0/).waitFor()
  assert.equal(count(), 1)
  assert.deepEqual(await pending(), [])
  assert.deepEqual(sent, [saved.request_id, saved.request_id, saved.request_id])
  await click('Voltar')
  await click('Desligar som')
  const games = [
    ['Trilha das Sílabas', 'trilha-das-silabas', 3],
    ['Casa das Rimas', 'casa-das-rimas', 2],
    ['Cesto das Coisas', 'cesto-das-coisas', 2],
    ['Antes e Depois', 'antes-e-depois', 1],
    ['Mapa dos Bichos', 'mapa-dos-bichos', 1],
  ]
  async function readHint(pattern) {
    await click('Dica')
    await click('Mais ajuda')
    const hint = await page.getByText(pattern).innerText()
    return hint.match(pattern)[1]
  }
  for (const [name, game, steps] of games) {
    await click(name)
    await button('Ouvir').waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
    for (let i = 0; i < steps; i++) {
      if (game === 'trilha-das-silabas') {
        await click('Bater')
        await click('Bater')
        await click('Conferir')
      } else if (game === 'casa-das-rimas') {
        await click(await readHint(/^.+ rima com ([a-záéíóúãç]+)\.$/))
      } else if (game === 'cesto-das-coisas') {
        const items = await readHint(/^Escolha (.+)\.$/)
        for (const item of items.split(' e ')) await click(item)
      } else if (game === 'antes-e-depois') {
        for (let j = 0; j < 2; j++) await click(await readHint(/^Agora escolha (.+)\.$/))
      } else {
        await click(await readHint(/^Use a seta (.+)\.$/))
        await click('Baixo')
      }
      await click(i + 1 === steps ? 'Concluir' : 'Próximo desafio')
    }
    await click('Escolher outro jogo')
    await click('Área do responsável')
    await page.getByText('Rodadas confirmadas: ' + (games.findIndex(item => item[1] === game) + 2)).waitFor()
    const row = db.prepare("SELECT child_id, correct, wrong FROM attempts WHERE game=?").get(game)
    assert.deepEqual({ ...row }, { child_id: 'child-1', correct: steps, wrong: 0 })
    await click('Voltar')
  }
  assert.equal(count(), 6)
  db.exec("UPDATE pro_licenses SET status='suspended',expires_at=NULL WHERE pro_id='pro-1'")
  await click('Área do responsável')
  await click('Sincronizar')
  await page.getByText(/Acesso interrompido/).waitFor()
  assert.equal(await button('Igual ou Diferente').count(), 0)
  console.log('Kids OK · convite, suspensão, pausa, fila, troca, reabertura, recibo perdido, reenvio único e cinco jogos sem áudio')
})
