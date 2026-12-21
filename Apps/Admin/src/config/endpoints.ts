export function resolveEndpoints(value: string | undefined, development: boolean) {
  const address = value?.trim() || (development ? 'http://127.0.0.1:3001/api' : '')
  const message =
    'Defina VITE_API_BASE_URL com a URL HTTP ou HTTPS terminada em /api, sem credenciais, consulta ou fragmento.'
  let url: URL
  try {
    url = new URL(address)
  } catch {
    throw new Error(message)
  }

  const path = url.pathname.replace(/\/+$/, '')
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    path !== '/api' ||
    (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
  ) {
    throw new Error(message)
  }

  return {
    API_BASE_URL: url.origin + path,
    SOCKET_URL: url.origin,
  }
}
