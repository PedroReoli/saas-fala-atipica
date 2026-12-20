const profiles = [
  [
    'Escolha uma figura',
    'Vamos brincar?',
    'Começar a brincar',
    'Encontre a bola',
  ],
  [
    'O dia de Bia',
    'Ainda não há atividades hoje.',
    'Ver orientação',
    'Converse sobre os objetos do jogo.',
  ],
  [
    'Concluir atendimento',
    'A sessão ainda não começou.',
    'Iniciar sessão',
    'Sessão em andamento',
  ],
  [
    'Turma Girassol',
    'Nenhuma turma cadastrada.',
    'Criar turma de teste',
    'Turma de teste criada',
  ],
]
const area = document.querySelector('article')
const state = document.querySelector('select')
const message = document.querySelector('[role=status]')
const buttons = [...document.querySelectorAll('nav button')]
let current = 0
let draft = ''
function action(label, run) {
  const button = document.createElement('button')
  button.textContent = label
  button.onclick = run
  area.append(button)
}
function render() {
  message.textContent = ''
  const [title, empty, label, result] = profiles[current]
  area.innerHTML = '<h1>' + title + '</h1>'
  buttons.forEach((b, i) =>
    b.setAttribute('aria-pressed', String(i === current)),
  )
  const retry = () => {
    state.value = 'ready'
    render()
    area.querySelector('button,textarea,select')?.focus()
  }
  if (state.value === 'denied' || state.value === 'loading') {
    message.textContent =
      state.value === 'denied'
        ? 'Acesso negado. Confira o vínculo.'
        : 'Carregando…'
    return
  }
  if (state.value === 'empty') {
    area.insertAdjacentHTML('beforeend', '<p>' + empty + '</p>')
    action(label, () => {
      retry()
      message.textContent = result
    })
    return
  }
  if (current === 2) {
    area.insertAdjacentHTML(
      'beforeend',
      '<p>Bia · 14h às 14h30</p><label>Nota privada<textarea rows="4"></textarea></label>',
    )
    const field = area.querySelector('textarea')
    field.value = draft
    field.oninput = () => {
      draft = field.value
      message.textContent = ''
    }
  }
  if (state.value !== 'ready') {
    message.textContent =
      (state.value === 'error' ? 'Falha ao consultar.' : 'Sem conexão.') +
      (draft ? ' Rascunho preservado.' : '')
    action('Tentar novamente', retry)
    return
  }
  if (current === 0) {
    area.innerHTML = '<h1>Onde está a bola?</h1><div class="pair"></div>'
    for (const item of ['bola', 'gato']) {
      const btn = document.createElement('button')
      btn.innerHTML =
        '<img alt="" src="../../../Apps/Kids/src/assets/images/adivinha/' +
        item +
        '.png">' +
        (item === 'bola' ? 'Bola' : 'Gato')
      btn.onclick = () => {
        message.textContent =
          item === 'bola'
            ? 'Você encontrou a bola!'
            : 'Procure a figura que rola.'
      }
      area.lastElementChild.append(btn)
    }
  } else if (current === 1) {
    area.insertAdjacentHTML(
      'beforeend',
      '<mark>Hoje</mark><h2>Uma rodada de Palavras</h2><p>Próximo encontro amanhã, às 14h.</p>',
    )
    action(label, () => {
      message.textContent = result
    })
  } else if (current === 2) {
    action('Revisar e concluir', () => {
      message.textContent = draft.trim()
        ? 'Simulação concluída. Nota privada sem compartilhamento.'
        : 'Escreva uma nota para revisar.'
    })
  } else {
    area.insertAdjacentHTML(
      'beforeend',
      '<label>Período<select><option>Novembro</option><option>Dezembro</option></select></label>',
    )
    action('Consultar atividade', () => {
      message.textContent = area.querySelector('select').selectedIndex
        ? 'Grupo pequeno. Indicador restrito.'
        : '12 participantes · 24 atividades em novembro.'
    })
  }
}
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      if (i !== current) draft = ''
      current = i
      state.value = 'ready'
      render()
    }),
)
state.onchange = render
render()
