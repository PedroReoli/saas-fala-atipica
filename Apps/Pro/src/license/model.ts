import { z } from 'zod'

export const contact = 'mailto:pedrosousa2160@gmail.com?subject=Licen%C3%A7a%20FalaAt%C3%ADpica%20PRO'
const record = z.object({
  proId: z.string().min(1),
  status: z.enum(['none', 'pending', 'active', 'expired', 'suspended']),
  expiresAt: z.iso.datetime().nullable(),
  monthlyCents: z.int().nonnegative().nullable().optional(),
  overdueCents: z.int().nonnegative().optional(),
  version: z.int().nonnegative(),
})
export type License = z.infer<typeof record>
export function readLicense(raw: unknown, owner: string) {
  const row = record.parse(raw)
  if (row.proId !== owner || (row.status === 'active' && !row.expiresAt)) throw Error('Licença inválida')
  return row
}
