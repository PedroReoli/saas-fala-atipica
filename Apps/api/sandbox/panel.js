const element = (id) => document.getElementById(id)
const result = element('result')
const profile = element('profile')
let ui

async function sandbox(path, method = 'GET', body) {
  const response = await fetch('/sandbox/' + path, {
    method,
    headers: { 'X-Fala-Sandbox': '1', ...(body && { 'Content-Type': 'application/json' }) },
    body: JSON.stringify(body),
    cache: 'no-store',
    redirect: 'error',
  })
  if (!response.ok) throw Error(String(response.status))
  if (response.status !== 204) return response.json()
}

function disable(value) {
  document.querySelectorAll('header button,header select').forEach((control) => (control.disabled = value))
}
async function perform(action) {
  disable(true)
  try {
    await action()
  } catch (error) {
    result.textContent =
      error.message === '429'
        ? 'Limite temporário. Aguarde um minuto.'
        : error.message === '409'
          ? 'Há requisições em andamento. Tente de novo em instantes.'
          : 'Operação não confirmada. Confira se o Sandbox está ativo e recarregue a página.'
  } finally {
    disable(false)
  }
}

function clear() {
  if (ui.authSelectors.authorized()?.has('bearer')) ui.authActions.logout(['bearer'])
  result.textContent = 'Sem perfil ativo. Escolha um perfil e clique em Usar perfil.'
}
element('clear').onclick = clear
profile.onchange = clear
element('login').onclick = () =>
  perform(async () => {
    clear()
    result.textContent = 'Entrando com o perfil de teste…'
    const credentials = await sandbox('profile/' + profile.value, 'POST')
    const response = await fetch(profile.value === 'admin' ? '/api/v1/admin/login' : '/api/v1/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
      redirect: 'error',
    })
    if (!response.ok) throw Error(String(response.status))
    const { data } = await response.json()
    ui.preauthorizeApiKey('bearer', data.token)
    result.textContent = 'Perfil ativo · ' + profile.selectedOptions[0].text + ' · ' + data.user.id
  })
element('generate').onclick = () =>
  reset({
    patients: Number(element('patients').value),
    days: Number(element('days').value),
    fault: element('fault').value,
  })
element('reset').onclick = () => reset()
function reset(options) {
  if (!confirm('Zerar todos os dados e sessões deste Sandbox, inclusive nas outras abas?')) return
  void perform(async () => {
    clear()
    result.textContent = 'Recriando os perfis de teste…'
    await sandbox('reset', 'POST', options)
    location.reload()
  })
}

void perform(async () => {
  const { expiresAt, ...options } = await sandbox('status')
  for (const key of ['patients', 'days', 'fault']) element(key).value = String(options[key])
  element('expiry').textContent = 'Encerra às ' + new Date(expiresAt).toLocaleTimeString('pt-BR')
  const spec = await (await fetch('/api/docs.json')).json()
  ui = SwaggerUIBundle({
    spec,
    dom_id: '#swagger-ui',
    validatorUrl: null,
    persistAuthorization: false,
    queryConfigEnabled: false,
    docExpansion: 'list',
    filter: true,
    defaultModelsExpandDepth: -1,
    requestInterceptor(request) {
      const url = new URL(request.url, location.origin)
      if (url.origin !== location.origin || !url.pathname.startsWith('/api/v1/'))
        throw Error('Destino fora do Sandbox.')
      return request
    },
  })
  clear()
  setTimeout(
    () => {
      clear()
      disable(true)
      element('swagger-ui').replaceChildren()
      result.textContent = 'Tempo encerrado. Inicie outro Sandbox para continuar.'
    },
    Math.max(0, expiresAt - Date.now()),
  )
})
