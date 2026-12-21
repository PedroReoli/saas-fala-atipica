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
  slot: z.int().min(1).max(5),
  goal: z.string().trim().min(1).max(180),
  guidance: z.string().trim().min(1).max(500),
  game: z.string().refine(id => activityNames.has(id)),
  status: z.enum(['active', 'completed', 'paused']),
  version: z.int().nonnegative(),
})
const entry = fields.extend({
  proId: z.string().min(1), name: z.string().min(1), updatedAt: z.iso.datetime(), version: z.int().positive(),
})
export const plan = z.strictObject({ items: entry.array().max(25).refine(rows => new Set(rows.map(g => g.proId + ":" + g.slot)).size === rows.length) })
export const history = z.strictObject({ items: entry.array().max(20) })
export type Goal = z.infer<typeof entry>
export function draft(mine?: Goal, slot = 1): z.infer<typeof fields> {
  if (!mine) return { slot, goal: '', guidance: '', game: 'palavras', status: 'paused', version: 0 }
  const { goal, guidance, game, status, version } = mine
  return { slot: mine.slot, goal, guidance, game, status, version }
}
export function confirmGoal(raw: unknown, userId: string, sent: ReturnType<typeof draft>) {
  const saved = entry.parse(raw)
  const normalized = fields.parse(sent)
  if (saved.slot !== sent.slot || saved.proId !== userId || saved.version !== sent.version + 1 ||
    saved.status !== sent.status || saved.game !== sent.game ||
    saved.goal !== normalized.goal || saved.guidance !== normalized.guidance) throw Error()
  return saved
}
