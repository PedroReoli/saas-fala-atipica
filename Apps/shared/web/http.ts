export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message?: string) {
    super(
      message ??
        (
          {
            0: 'Sem resposta do servidor. Confira a conexão e recarregue antes de repetir uma gravação.',
            400: 'Confira os campos informados.',
            401: 'Confira o acesso e entre novamente.',
            403: 'Ação sem permissão.',
            404: 'Registro ou vínculo indisponível.',
            409: 'O registro mudou ou o horário está ocupado. Atualize antes de tentar novamente.',
            429: 'Muitas consultas. Aguarde um minuto.',
          } as Record<number, string>
        )[status] ??
        'Não foi possível confirmar a operação.',
    )
    this.status = status
  }
}

export function transport(base: string, token = '', denied = () => {}) {
  async function request<T>(
    path: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
    body?: unknown,
  ): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(base + '/v1' + path, {
        method,
        signal: controller.signal,
        redirect: 'error',
        cache: 'no-store',
        headers: {
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: JSON.stringify(body),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        if (token && (response.status === 401 || result?.error?.code === 'NO_LINK')) denied()
        if (response.status === 403 && result?.error?.code === 'LICENSE_REQUIRED')
          throw new ApiError(403, 'Procure a coordenação para conferir a licença antes de criar grupos ou usar convites.')
        if (response.status === 409 && result?.error?.code === 'LAST_PRO')
          throw new ApiError(409, 'Convide um responsável e aguarde o aceite antes de encerrar o vínculo.')
        throw new ApiError(response.status)
      }
      if (result?.data == null) throw new ApiError(502)
      return result.data as T
    } catch (e) {
      if (e instanceof ApiError) throw e
      throw new ApiError(0)
    } finally {
      clearTimeout(timer)
    }
  }
  async function list<T>(path: string) {
    const rows: T[] = []
    const limit = 50
    for (let offset = 0; offset <= 100000; offset += limit) {
      const data = await request<{ items: T[]; limit: number; offset: number }>(
        path + (path.includes('?') ? '&' : '?') + 'limit=' + limit + '&offset=' + offset,
      )
      if (
        !Array.isArray(data.items) ||
        data.offset !== offset ||
        data.limit !== limit ||
        data.items.length > limit
      )
        throw new ApiError(502)
      rows.push(...data.items)
      if (data.items.length < limit) return rows
    }
    throw new ApiError(502)
  }
  return { request, list }
}
