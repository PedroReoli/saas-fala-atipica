import { z } from 'zod'

export const activityNames = new Map([
  ['igual-diferente', 'Igual ou Diferente'],
  ['cena-certa', 'Cena Certa'],
  ['adivinha', 'Adivinha'],
  ['palavras', 'Palavras'],
  ['memoria-auditiva', 'Memória Auditiva'],
  ['monte-a-frase', 'Monte a Frase'],
  ['trilha-das-silabas', 'Trilha das Sílabas'],
  ['casa-das-rimas', 'Casa das Rimas'],
  ['cesto-das-coisas', 'Cesto das Coisas'],
  ['antes-e-depois', 'Antes e Depois'],
  ['mapa-dos-bichos', 'Mapa dos Bichos'],
])

export const states = { active: 'Em andamento', completed: 'Concluído', paused: 'Pausado · privado' }
const fields = z.strictObject({
  goal: z.string().trim().min(1).max(180),
  guidance: z.string().trim().min(1).max(500),
  game: z.string().refine(id => activityNames.has(id)),
  status: z.enum(['active', 'completed', 'paused']),
  version: z.int().nonnegative(),
})
const entry = fields.extend({
  proId: z.string().min(1), name: z.string().min(1), updatedAt: z.iso.datetime(), version: z.int().positive(),
})
export const plan = z.strictObject({ items: entry.array().max(5) })
export type Goal = z.infer<typeof entry>
export function draft(mine?: Goal): z.infer<typeof fields> {
  if (!mine) return { goal: '', guidance: '', game: 'palavras', status: 'paused', version: 0 }
  const { goal, guidance, game, status, version } = mine
  return { goal, guidance, game, status, version }
}
export function confirmGoal(raw: unknown, userId: string, sent: ReturnType<typeof draft>) {
  const saved = entry.parse(raw)
  const normalized = fields.parse(sent)
  if (saved.proId !== userId || saved.version !== sent.version + 1 ||
    saved.status !== sent.status || saved.game !== sent.game ||
    saved.goal !== normalized.goal || saved.guidance !== normalized.guidance) throw Error()
  return saved
}
