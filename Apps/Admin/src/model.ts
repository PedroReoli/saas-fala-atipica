import { z } from 'zod'
const id = z.string().min(1)
const person = z.object({ id, name: id, email: z.email() })
export const roles = { kid: 'Criança', tutor: 'Responsável', pro: 'Profissional', manager: 'Gestor' }
export const plans = { basic: 'Essencial', plus: 'Plus', enterprise: 'Empresarial' }
export const states = { active: 'Ativa', suspended: 'Suspensa', expired: 'Vencida', none: 'Sem licença' }
const count = z.int().nonnegative()
export const sessionSchema = z
  .object({ token: id, user: person.extend({ role: z.literal('admin') }), expiresAt: z.iso.datetime() })
  .refine((s) => Date.parse(s.expiresAt) > Date.now())
export type Session = z.infer<typeof sessionSchema>
export const dashboard = z.object({
  accounts: count,
  blocked: count,
  organizations: count,
  activeLicenses: count,
  expiredLicenses: count,
  monthlyCents: count,
})
export const account = person.extend({
  role: z.enum(['kid', 'tutor', 'pro', 'manager']),
  blocked: z.boolean(),
  authenticator: z.enum(['pending', 'issued', 'confirmed']).optional(),
})
export const license = z.object({
  orgId: id,
  name: id,
  plan: z.enum(['basic', 'plus', 'enterprise']),
  status: z.enum(['active', 'suspended', 'expired', 'none']),
  monthlyCents: count,
  expiresAt: z.iso.datetime().nullable(),
  version: count,
})
const event = z.object({
  id: count,
  requestId: id.nullable(),
  actorId: id.nullable(),
  action: id,
  createdAt: z.iso.datetime(),
})
export type Account = z.infer<typeof account>
export type License = z.infer<typeof license>
export const pageSize = 20
function page<T extends z.ZodType>(row: T) {
  return z.object({
    items: z.array(row).max(pageSize),
    total: count,
    limit: z.literal(pageSize),
    offset: count,
  })
}
export const categories = {
  access: 'Acesso',
  correct: 'Correção',
  remove: 'Exclusão',
  revoke: 'Consentimento',
}
export const progress = { received: 'Recebido', review: 'Em análise', answered: 'Resposta registrada' }
export const ticket = z.object({
  id: z.uuid(),
  accountId: id,
  kind: z.enum(['access', 'correct', 'remove', 'revoke']),
  state: z.enum(['received', 'review', 'answered']),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type Ticket = z.infer<typeof ticket>
export const proStates = { ...states, pending: 'Aguardando aprovação' }
export const proLicense = z.object({
  linkedChildren: count.optional(),
  plan: z.object({
    label: id, childLimit: z.int().positive(), kind: z.enum(['standard', 'trial', 'coupon']),
    discountCents: count.optional(), coupon: id.optional(),
  }).nullable().optional(),
  proId: id,
  verification: z.enum(['registry','education']).nullable(),
  monthlyCents: count.nullable(),
  checkedAt: z.iso.datetime().nullable(),
  overdueCents: count,
  name: id,
  email: z.email(),
  status: z.enum(['pending', 'active', 'expired', 'suspended']),
  expiresAt: z.iso.datetime().nullable(),
  version: z.int().positive(),
})
export type ProLicense = z.infer<typeof proLicense>
export const pages = {
  'pro-licenses': page(proLicense),
  privacy: page(ticket),
  accounts: page(account),
  licenses: page(license),
  audit: page(event),
}
export type Section = keyof typeof pages
export const money = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export function price(raw: string) {
  if (!/^\d{1,7}([,.]\d{1,2})?$/.test(raw)) throw Error('Confira o valor mensal.')
  const [whole, part = ''] = raw.split(/[,.]/)
  return Number(whole) * 100 + Number(part.padEnd(2, '0'))
}
export function client(base: string, denied: () => void, token = '') {
  return async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    body?: unknown,
    method = body ? 'POST' : 'GET',
  ): Promise<T> {
    let response
    try {
      response = await fetch(base + '/v1/admin/' + path, {
        method,
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
        headers: {
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
      })
    } catch {
      throw Error('Sem resposta. Atualize os dados antes de repetir uma alteração.')
    }
    if (!response.ok) {
      if (token && [401, 403].includes(response.status)) denied()
      throw Error(
        (
          {
            400: 'Confira os campos informados.',
            401: 'Acesso recusado. Confira suas credenciais.',
            403: 'Acesso restrito à administração.',
            409: 'Conflito de cadastro ou de versão. Atualize a lista.',
            429: 'Muitas tentativas. Aguarde um minuto.',
          } as Record<number, string>
        )[response.status] ?? 'Operação indisponível. Atualize os dados antes de repetir.',
      )
    }
    const value = schema.safeParse((await response.json().catch(() => null))?.data)
    if (!value.success) throw Error('Resposta inesperada. Confira os dados antes de repetir.')
    return value.data
  }
}
export type Request = ReturnType<typeof client>

export function commercialTerms(data: FormData) {
  const kind = String(data.get('mode'))
  const monthlyCents = kind === 'trial' ? 0 : price(String(data.get('monthly')))
  const discountCents = kind === 'coupon' ? price(String(data.get('discount'))) : 0
  if (kind === 'coupon' && (!discountCents || discountCents > monthlyCents))
    throw Error('O desconto deve ser positivo e não pode ultrapassar a mensalidade.')
  return {
    monthlyCents,
    plan: kind === 'none' ? null : {
      kind, label: String(data.get('planLabel')).trim(), childLimit: Number(data.get('childLimit')),
      ...(kind === 'coupon' && { coupon: String(data.get('coupon')).toUpperCase(), discountCents }),
    },
  }
}
