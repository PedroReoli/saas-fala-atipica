import manifest from '../../app.json' with { type: 'json' }
import type { GameId } from '../games/types'

export type Session = {
  token: string
  userId: string
  childId: string
  name: string
  expiresAt: string
}

export type Attempt = {
  requestId: string
  game: string
  level: number
  category: string
  correct: number
  wrong: number
  seconds: number
  playedAt: string
}

type Storage = {
  getAllKeys(): Promise<readonly string[]>
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const games = [
  'igual-diferente', 'cena-certa', 'adivinha', 'palavras', 'memoria-auditiva', 'monte-a-frase',
  'trilha-das-silabas', 'casa-das-rimas', 'cesto-das-coisas', 'antes-e-depois', 'mapa-dos-bichos',
]
const uuid = /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i
const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,128}$/.test(v)
const integer = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const invalid = () => new ApiError(502, 'A resposta não pôde ser confirmada. Tente novamente.')
const expired = () => new ApiError(401, 'A sessão terminou. Peça a um responsável para entrar novamente.')
const storageFailure = () => new ApiError(507, 'Não foi possível acessar as rodadas neste aparelho. Confira o espaço disponível.')

// Projetar apenas os campos do contrato. Objetos extras da tela nunca vão para a fila.
function attempt(value: unknown): Attempt {
  if (!record(value)) throw invalid()
  const { requestId, game, level, category, correct, wrong, seconds, playedAt } = value
  if (typeof requestId !== 'string' || !uuid.test(requestId) ||
      typeof game !== 'string' || !games.includes(game) || !integer(level, 100) || level < 1 ||
      typeof category !== 'string' || !category.trim() || category.trim().length > 60 ||
      !integer(correct, 100) || !integer(wrong, 100) || correct + wrong < 1 || correct + wrong > 100 ||
      !integer(seconds, 86400) || typeof playedAt !== 'string' || !playedAt.endsWith('Z') ||
      !Number.isFinite(Date.parse(playedAt))) {
    throw new ApiError(400, 'Confira os dados da rodada antes de tentar novamente.')
  }
  return { requestId, game, level, category: category.trim(), correct, wrong, seconds,
    playedAt: new Date(playedAt).toISOString() }
}

function httpError(status: number, login: boolean) {
  if (login && [400, 401].includes(status)) return new ApiError(status, 'Confira o e-mail e a senha ou aguarde um minuto.')
  if (status === 401) return expired()
  if (status === 403 || status === 404) return new ApiError(status, 'Peça a um responsável para conferir o vínculo da criança.')
  if (status === 409) return new ApiError(status, 'Já existe outra rodada com esta identificação.')
  if (status === 429) return new ApiError(status, 'Aguarde um minuto e tente novamente.')
  if (status === 400) return new ApiError(status, 'Confira os dados e o relógio do aparelho.')
  return new ApiError(status, 'O serviço não está disponível agora. Tente novamente em instantes.')
}

async function local<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw storageFailure()
  }
}

// Uma falha chega ao chamador, mas não impede a próxima operação da mesma conta.
function serial() {
  const active = new Map<string, Promise<void>>()
  return async function run(key: string, work: () => Promise<void>) {
    const previous = active.get(key) ?? Promise.resolve()
    const next = previous.then(work, work)
    active.set(key, next)
    try {
      await next
    } finally {
      if (active.get(key) === next) active.delete(key)
    }
  }
}

export function createClient(base: string, storage: Storage, send: typeof fetch) {
  const api = base + '/v1'
  const sending = serial()
  const writing = serial()

  async function request(path: string, token?: string, body?: object) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await send(api + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        redirect: 'error',
      })
      if (!response.ok) throw httpError(response.status, path === '/login')
      const envelope: unknown = await response.json()
      if (!record(envelope) || !record(envelope.data)) throw invalid()
      return envelope.data
    } catch (error) {
      if (error instanceof ApiError) throw error
      if (error instanceof SyntaxError) throw invalid()
      throw new ApiError(0, 'Sem conexão com o serviço. Confira a rede e tente novamente.')
    } finally {
      clearTimeout(timer)
    }
  }

  async function login(email: string, password: string, invitation = ''): Promise<Session> {
    const code = invitation.trim()
    if (code && !/^[\w-]{43}$/.test(code)) throw new ApiError(400, 'Confira o código de convite do Tutors.')
    const { token, user, expiresAt } = await request('/login', undefined, { email: email.trim(), password, client: { app: 'kids', release: manifest.expo.version } })
    if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) throw invalid()
    try {
      if (!record(user) || !isId(user.id) || typeof expiresAt !== 'string' || !Number.isFinite(Date.parse(expiresAt))) throw invalid()
      if (Date.parse(expiresAt) <= Date.now()) throw expired()
      if (user.role !== 'kid') throw new ApiError(403, 'Use a conta infantil para entrar no Kids.')
      if (code) {
        try {
          await request('/invitations/accept', token, { code })
        } catch (error) {
          if (error instanceof ApiError && [400, 403, 404, 409].includes(error.status))
            throw new ApiError(error.status, 'Convite indisponível. Se já aceitou, entre sem o código. Caso contrário, peça outro no Tutors.')
          throw error
        }
      }
      const { items } = await request('/children?limit=2', token)
      if (!Array.isArray(items)) throw invalid()
      if (items.length !== 1) throw new ApiError(403, 'Peça ao responsável o convite do Tutors e confira o acesso com o profissional.')
      const child: unknown = items[0]
      if (!record(child) || !isId(child.id) || typeof child.name !== 'string' || !child.name.trim()) throw invalid()
      return { token, userId: user.id, childId: child.id, name: child.name, expiresAt }
    } catch (error) {
      // Não deixar uma sessão válida de outro perfil aberta após recusar o login.
      await request('/logout', token, {})
      throw error
    }
  }

  async function logout(session: Session) {
    const result = await request('/logout', session.token, {})
    if (result.revoked !== true) throw invalid()
  }

  function scope(session: Session) {
    if (!isId(session.userId) || !isId(session.childId)) throw invalid()
    return 'fa:kids:' + encodeURIComponent(api) + ':' + session.userId + ':' + session.childId + ':'
  }

  function path(session: Session) {
    if (!(Date.parse(session.expiresAt) > Date.now())) throw expired()
    return '/children/' + encodeURIComponent(session.childId) + '/attempts'
  }

  async function checkSettings(session: Session, pin?: string): Promise<boolean> {
    if (!(Date.parse(session.expiresAt) > Date.now())) throw expired()
    const route = '/children/' + encodeURIComponent(session.childId) + '/settings-pin'
    if (pin === undefined) {
      const result = await request(route, session.token)
      if (typeof result.enabled !== 'boolean') throw invalid()
      return result.enabled
    }
    if (!/^[0-9]{6}$/.test(pin)) throw new ApiError(400, 'Use seis números.')
    const result = await request(route + '/verify', session.token, { pin })
    if (result.verified !== true) throw invalid()
    return true
  }

  async function practice(session: Session, post?: {task:string; id:string; choice:string}) {
    if (!(Date.parse(session.expiresAt)>Date.now())) throw expired()
    const root='/children/'+encodeURIComponent(session.childId)+'/studio/'
    if(!post) return request(root+'play',session.token)
    if(!uuid.test(post.task)||!uuid.test(post.id)) throw invalid()
    const data=await request(root+post.task+'/answers',session.token,{id:post.id,choice:post.choice})
    if(data.id!==post.id||typeof data.correct!=='boolean') throw invalid()
    return data
  }

  async function difficulty(session: Session) {
    if (!(Date.parse(session.expiresAt) > Date.now())) throw expired()
    const { min, max, adaptive } = await request('/children/' + encodeURIComponent(session.childId) + '/practice/difficulty', session.token)
    if (!integer(min, 3) || !integer(max, 3) || min < 1 || min > max || typeof adaptive !== 'boolean') throw invalid()
    return { min, max, adaptive }
  }

  async function recommendations(session: Session): Promise<GameId[]> {
    if (!(Date.parse(session.expiresAt) > Date.now())) throw expired()
    const result = await request('/children/' + encodeURIComponent(session.childId) + '/recommendations?scope=all', session.token)
    const ids = result.games
    if (!Array.isArray(ids) || ids.length > games.length || new Set(ids).size !== ids.length ||
      !ids.every(id => typeof id === 'string' && games.includes(id))) throw invalid()
    return ids
  }

  async function history(session: Session): Promise<{ total: number; achievements: string[] }> {
    const { total, achievements } = await request(path(session) + '?limit=1', session.token)
    if (!integer(total, Number.MAX_SAFE_INTEGER) || !Array.isArray(achievements) ||
        !achievements.every(item => typeof item === 'string')) throw invalid()
    return { total, achievements }
  }

  async function loadPending(session: Session): Promise<Attempt[]> {
    const prefix = scope(session)
    return local(async () => {
      const rows: Attempt[] = []
      for (const key of await storage.getAllKeys()) {
        if (!key.startsWith(prefix)) continue
        const raw = await storage.getItem(key)
        if (raw === null) continue
        try {
          const item = attempt(JSON.parse(raw))
          if (prefix + item.requestId !== key) throw invalid()
          rows.push(item)
        } catch {
          throw new ApiError(507, 'Uma rodada local precisa de revisão. Os dados foram preservados.')
        }
      }
      return rows.sort((a, b) => a.playedAt.localeCompare(b.playedAt) || a.requestId.localeCompare(b.requestId))
    })
  }

  async function enqueue(session: Session, value: Attempt) {
    const item = attempt(value)
    const key = scope(session) + item.requestId
    const raw = JSON.stringify(item)
    await writing(key, () => local(async () => {
      const previous = await storage.getItem(key)
      if (previous === null) await storage.setItem(key, raw)
      else if (previous !== raw) throw httpError(409, false)
    }))
  }

  async function sync(session: Session, count?: (pending: number) => void) {
    const prefix = scope(session)
    await sending(prefix, async () => {
      const rows = await loadPending(session)
      count?.(rows.length)
      for (const item of rows) {
        const receipt = await request(path(session), session.token, item)
        if (typeof receipt.id !== 'string' || !uuid.test(receipt.id) ||
            !Object.entries(item).every(([field, value]) => receipt[field] === value)) throw invalid()
        const key = prefix + item.requestId
        await writing(key, () => local(async () => {
          const raw = await storage.getItem(key)
          if (raw === null) return
          if (raw !== JSON.stringify(item)) throw httpError(409, false)
          await storage.removeItem(key)
        }))
      }
    })
  }

  async function syncProgress(session: Session, count: (pending: number) => void) {
    try {
      await sync(session, count)
      const result = await history(session)
      count((await loadPending(session)).length)
      return result
    } catch (error) {
      // Pode haver recibos aceitos e novas rodadas na fila mesmo quando a rede falha.
      // Uma falha na recontagem não deve ocultar a perda de acesso.
      try {
        count((await loadPending(session)).length)
      } catch (localError) {
        if (!(error instanceof ApiError && [401, 403, 404].includes(error.status))) throw localError
      }
      throw error
    }
  }

  return { practice, difficulty, checkSettings, login, logout, loadPending, enqueue, sync, history, syncProgress, recommendations }
}
