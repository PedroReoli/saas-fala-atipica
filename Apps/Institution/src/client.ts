import manifest from '../package.json' with { type: 'json' }
import { z } from 'zod'
import { transport, ApiError } from '../../shared/web/http'
import { API_BASE_URL } from './config/api'
export { ApiError }
export const organization = z.strictObject({
  id: z.string(),
  name: z.string(),
  role: z.enum(['owner', 'manager', 'pro']),
})
export type Organization = z.infer<typeof organization>
export const person = z.object({ id: z.string(), name: z.string() })
export async function login(email: string, password: string, denied: () => void, otp = '') {
  const result = await transport(API_BASE_URL).request('/login', 'POST', { email, password, ...(otp && { otp }), client: { app: 'institution', release: manifest.version } })
  const { user, token, expiresAt } = z
    .object({
      token: z.string().length(43),
      user: person.extend({ role: z.enum(['kid', 'tutor', 'manager', 'pro']) }),
      expiresAt: z.iso.datetime(),
    })
    .parse(result)
  const api = transport(API_BASE_URL, token, denied)
  if (user.role === 'kid') {
    await api.request('/logout', 'POST', {})
    throw new ApiError(403, 'Peça a um adulto para acessar a instituição.')
  }
  return { ...api, user, expiresAt }
}
export type Client = Awaited<ReturnType<typeof login>>
export function message(e: unknown) {
  return e instanceof ApiError
    ? e.message
    : 'O servidor não confirmou a operação. Consulte os dados antes de repetir.'
}
export async function pages<T>(client: Client, path: string, schema: z.ZodType<T>) {
  const items: T[] = []
  for (let offset = 0; offset <= 100000; offset += 100) {
    const result = await client.request(path + '?limit=100&offset=' + offset)
    const rows = z.object({ items: z.array(schema).max(100) }).parse(result).items
    items.push(...rows)
    if (rows.length < 100) return items
  }
  throw new ApiError(502)
}
