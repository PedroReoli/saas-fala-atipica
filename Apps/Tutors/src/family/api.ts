import manifest from '../../app.json' with { type: 'json' }
import { z } from 'zod'
import { API_BASE_URL } from '../config/api'
import type { Appointment, Child, Message, Overview, Session } from './types'

const id = z.string().regex(/^[\w-]{1,128}$/)
const token = z.string().regex(/^[\w-]{43}$/)
const instant = z.iso.datetime()
const version = z.int().positive()
const child = z.strictObject({ id, name: z.string().min(1).max(120) })
const credentials = z.strictObject({
  token,
  expiresAt: instant,
  user: child.extend({ role: z.enum(['kid', 'pro', 'manager', 'tutor']), email: z.email() }),
})
const attempt = z
  .strictObject({
    id: z.uuid(),
    requestId: z.uuid(),
    category: z.string().min(1).max(60),
    game: z.enum([
      'igual-diferente',
      'cena-certa',
      'adivinha',
      'palavras',
      'memoria-auditiva',
      'monte-a-frase',
      'trilha-das-silabas',
      'casa-das-rimas',
      'cesto-das-coisas',
      'antes-e-depois',
      'mapa-dos-bichos',
    ]),
    level: z.int().min(1).max(100),
    correct: z.int().min(0).max(100),
    wrong: z.int().min(0).max(100),
    score: z.int().min(0).max(100),
    playedAt: instant,
    seconds: z.int().min(0).max(86400),
  })
  .refine(
    (item) =>
      item.correct + item.wrong <= 100 &&
      item.score === Math.round((100 * item.correct) / (item.correct + item.wrong)),
  )
const history = z
  .strictObject({
    items: z.array(attempt).max(100),
    total: z.int().nonnegative(),
    average: z.int().min(0).max(100).nullable(),
    achievements: z.array(z.string()),
  })
  .refine(
    (data) =>
      data.items.length === Math.min(data.total, 100) && (data.total === 0) === (data.average === null),
  )
const appointment = z.strictObject({
  id,
  childId: id,
  proId: id,
  startsAt: instant,
  endsAt: instant,
  durationMinutes: z.int().min(5).max(240),
  confirmed: z.boolean(),
  version,
  state: z.enum(['planned', 'started', 'finished', 'cancelled']),
})
const report = z.strictObject({
  id,
  childId: id,
  appointmentId: id,
  proId: id,
  tutorId: id,
  version,
  updatedAt: instant,
  summary: z.string().min(1).max(4000),
  guidance: z.string().min(1).max(2000).nullable(),
})
const message = z.strictObject({
  id,
  senderId: id,
  recipientId: id,
  requestId: z.uuid(),
  createdAt: instant,
  text: z.string().min(1).max(2000),
})
const revoked = z.strictObject({ revoked: z.literal(true) })

const notices: Record<number, string> = {
  0: 'Sem comunicação com o serviço. Verifique sua conexão.',
  400: 'Confira os dados informados.',
  401: 'Sua sessão terminou. Entre novamente.',
  403: 'Esta conta não tem acesso a essa ação.',
  404: 'Não encontramos o registro ou o vínculo foi encerrado.',
  409: 'O registro mudou. Atualize antes de tentar novamente.',
  429: 'Muitas tentativas. Aguarde um minuto e tente novamente.',
  502: 'Não foi possível conferir a resposta. Atualize os dados.',
}

export class ApiError extends Error {
  readonly status: number
  readonly missingRecipient: boolean
  constructor(status: number, detail?: string, missingRecipient = false) {
    super(detail ?? notices[status] ?? 'O serviço está indisponível. Tente novamente mais tarde.')
    this.name = 'ApiError'
    this.status = status
    this.missingRecipient = missingRecipient
  }
}

function segment(value: string) {
  if (!id.safeParse(value).success) throw new ApiError(400)
  return value
}

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  session?: z.infer<typeof credentials>,
  method = 'GET',
  body?: object,
): Promise<T> {
  if (session && path !== '/logout' && session.user.role !== 'tutor') throw new ApiError(403)
  if (session && (!token.safeParse(session.token).success || !(Date.parse(session.expiresAt) > Date.now())))
    throw new ApiError(401)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch(API_BASE_URL + '/v1' + path, {
      method,
      signal: controller.signal,
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(session && { Authorization: 'Bearer ' + session.token }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      if (path === '/login' && [400, 401].includes(response.status)) {
        throw new ApiError(response.status, 'Confira o e-mail e a senha ou aguarde um minuto.')
      }
      if (response.status === 404 && path.endsWith('/invitations')) {
        const missing = z.object({ error: z.object({ code: z.literal('NOT_FOUND') }) })
        if (missing.safeParse(await response.json()).success) {
          throw new ApiError(404, 'Confira o e-mail e a função da conta convidada.', true)
        }
      }
      throw new ApiError(response.status)
    }
    const envelope = z.strictObject({ data: schema }).safeParse(await response.json())
    if (!envelope.success) throw new ApiError(502)
    return envelope.data.data
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof SyntaxError) throw new ApiError(502)
    throw new ApiError(0)
  } finally {
    clearTimeout(timer)
  }
}

export async function login(email: string, password: string): Promise<Session> {
  const value = await request('/login', credentials, undefined, 'POST', { email: email.trim(), password, client: { app: 'tutors', release: manifest.expo.version } })
  if (Date.parse(value.expiresAt) <= Date.now()) throw new ApiError(401)
  if (value.user.role !== 'tutor') {
    // Uma credencial válida de outro produto não deve abrir uma sessão no Tutors.
    await request('/logout', revoked, value, 'POST')
    throw new ApiError(403, 'Use uma conta de responsável para entrar no Tutors.')
  }
  return { ...value, user: { ...value.user, role: value.user.role } }
}

export async function logout(session: Session) {
  await request('/logout', revoked, session, 'POST')
}

async function pages<T extends { id: string }>(
  path: string,
  item: z.ZodType<T>,
  session: Session,
): Promise<T[]> {
  const rows: T[] = []
  const ids = new Set<string>()
  const limit = 50
  for (let offset = 0; offset <= 100000; offset += limit) {
    const page = z.strictObject({
      items: z.array(item).max(limit),
      limit: z.literal(limit),
      offset: z.literal(offset),
    })
    const result = await request(path + '?limit=' + limit + '&offset=' + offset, page, session)
    for (const row of result.items) {
      if (ids.has(row.id)) throw new ApiError(409)
      ids.add(row.id)
      rows.push(row)
    }
    if (result.items.length < limit) return rows
  }
  throw new ApiError(502)
}

export function children(session: Session): Promise<Child[]> {
  return pages('/children', child, session)
}

export async function load(session: Session, childId: string): Promise<Overview> {
  const prefix = '/children/' + segment(childId)
  const [recent, appointments, contacts, messages, reports] = await Promise.all([
    request(prefix + '/attempts?limit=100', history, session),
    pages(
      prefix + '/appointments',
      appointment.refine((a) => a.childId === childId),
      session,
    ),
    pages(prefix + '/contacts', child, session),
    pages(
      prefix + '/messages',
      message.refine((m) => m.senderId === session.user.id || m.recipientId === session.user.id),
      session,
    ),
    pages(
      prefix + '/reports',
      report.refine((r) => r.childId === childId && r.tutorId === session.user.id),
      session,
    ),
  ])
  const now = Date.now()
  const next = appointments.find((a) => a.state === 'planned' && Date.parse(a.startsAt) >= now) ?? null
  return {
    attempts: recent.items,
    total: recent.total,
    average: recent.average,
    achievements: recent.achievements,
    appointments,
    next,
    contacts,
    messages,
    reports,
  }
}

export async function confirm(session: Session, childId: string, current: Appointment): Promise<Appointment> {
  if (current.childId !== childId || current.confirmed || current.state !== 'planned') throw new ApiError(409)
  const path = '/children/' + segment(childId) + '/appointments/' + segment(current.id)
  return request(
    path,
    appointment.refine(
      (row) =>
        row.id === current.id &&
        row.childId === childId &&
        row.confirmed &&
        row.version === current.version + 1 &&
        row.startsAt === current.startsAt,
    ),
    session,
    'PATCH',
    { action: 'confirm', version: current.version },
  )
}

export async function send(
  session: Session,
  childId: string,
  recipientId: string,
  text: string,
  requestId: string,
): Promise<Message> {
  const body = { recipientId, text: text.trim(), requestId }
  const receipt = message.refine(
    (m) =>
      m.senderId === session.user.id &&
      m.recipientId === recipientId &&
      m.requestId === requestId &&
      m.text === body.text,
  )
  return request('/children/' + segment(childId) + '/messages', receipt, session, 'POST', body)
}

export async function accept(session: Session, code: string): Promise<Child> {
  return request('/invitations/accept', child, session, 'POST', { code: code.trim() })
}

export async function invite(
  session: Session,
  childId: string,
  email: string,
  role: 'pro' | 'tutor' | 'kid',
): Promise<string> {
  const schema = z.strictObject({ code: token, expiresAt: instant })
  const receipt = await request('/children/' + segment(childId) + '/invitations', schema, session, 'POST', {
    email: email.trim(),
    role,
  })
  return receipt.code
}

export async function revoke(session: Session, childId: string, userId: string) {
  await request('/children/' + segment(childId) + '/links/' + segment(userId), revoked, session, 'DELETE')
}

const privacyKind = z.enum(['access','correct','remove','revoke'])
const ticket = z.strictObject({id:z.uuid(), accountId:id,kind:privacyKind,state:z.enum(['received','review','answered']),createdAt:instant,updatedAt:instant})
export type Ticket=z.infer<typeof ticket>
export async function privacy(session:Session,kind?:Ticket['kind']){
 if(kind){
  const receipt=await request('/privacy',ticket,session,'POST',{kind})
  if(receipt.accountId!==session.user.id||receipt.kind!==kind)throw new ApiError(502)
 }
 const result=await request('/privacy?limit=25',z.strictObject({items:z.array(ticket),limit:z.int(),offset:z.int(),total:z.int()}),session)
 if(result.items.some(row=>row.accountId!==session.user.id))throw new ApiError(502)
 return result.items
}

const transferRecord = z.strictObject({ requestId: z.uuid(), expiresAt: instant })
const continuityProfile = child.extend({
  team: z.array(child.extend({ active: z.boolean() })).max(5),
  pending: transferRecord.nullable(),
})
export type ContinuityProfile = z.infer<typeof continuityProfile>

export function continuity(session: Session) {
  return pages('/continuity', continuityProfile, session)
}

export function authorizeTransfer(session: Session, childId: string, outgoing: string | null, email: string) {
  return request('/continuity', transferRecord.extend({ code: token }), session, 'POST', {
    childId: segment(childId), outgoing: outgoing === null ? null : segment(outgoing),
    email: email.trim(), consent: true,
  })
}

export function cancelTransfer(session: Session, childId: string, requestId: string) {
  return request('/continuity', revoked, session, 'DELETE', { childId: segment(childId), requestId })
}
