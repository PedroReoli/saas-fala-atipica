import manifest from '../../package.json' with { type: 'json' }
import { z } from 'zod'
import { ApiError, transport } from '../../../shared/web/http'
import { API_BASE_URL } from '../config/api'
export { ApiError }
export const childSchema = z.object({ id: z.string().regex(/^[\w-]{1,128}$/), name: z.string().min(1) })
export type Child = z.infer<typeof childSchema>
export const appointmentSchema = z.strictObject({
  id: z.string(),
  childId: z.string(),
  proId: z.string(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  durationMinutes: z.int().positive(),
  confirmed: z.boolean(),
  version: z.int().positive(),
  state: z.enum(['planned', 'started', 'finished', 'cancelled']),
})
export type Appointment = z.infer<typeof appointmentSchema>
export async function login(email: string, password: string, denied: () => void, otp = '') {
  const result = await transport(API_BASE_URL).request('/login', 'POST', { email, password, ...(otp && { otp }), client: { app: 'pro', release: manifest.version } })
  const { token, user, expiresAt } = z
    .object({
      token: z.string().length(43),
      user: childSchema.extend({ role: z.string() }),
      expiresAt: z.iso.datetime(),
    })
    .parse(result)
  const api = transport(API_BASE_URL, token, denied)
  if (user.role !== 'pro') {
    await api.request('/logout', 'POST', {})
    throw new ApiError(403, 'Use uma conta de profissional.')
  }
  return { ...api, user, expiresAt }
}
export type Client = Awaited<ReturnType<typeof login>>
export const message = (e: unknown) =>
  e instanceof ApiError ? e.message : 'Resposta inesperada. Confira os dados antes de tentar novamente.'
