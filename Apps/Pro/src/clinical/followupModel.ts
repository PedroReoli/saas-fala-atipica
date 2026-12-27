import { z } from 'zod'

const monthly = z.strictObject({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), samples: z.int().positive(),
  opportunities: z.int().positive(), occurrences: z.int().nonnegative(),
}).refine(row => row.occurrences <= row.opportunities && row.samples <= row.opportunities)
export const series = z.strictObject({
  items: monthly.array().max(12).refine(items => items.every((item, i) => !i || item.month > items[i - 1].month)),
})
type Month = z.infer<typeof monthly>
export function summarizeMonths(rows: Month[]) {
  const totals = rows.reduce((sum, row) => ({
    samples: sum.samples + row.samples,
    occurrences: sum.occurrences + row.occurrences,
    opportunities: sum.opportunities + row.opportunities,
  }), { samples: 0, occurrences: 0, opportunities: 0 })
  if (!totals.opportunities) return null
  return { ...totals, percent: Math.round(100 * totals.occurrences / totals.opportunities) }
}

// Os registros de uma dupla são devolvidos em três linhas pela API.
export function teamDraft(kind: 'activity' | 'plan' | 'meeting', content: string) {
  if (kind === 'meeting') return null
  const prefix = kind === 'activity' ? 'Atividade · ' : 'Plano conjunto · '
  const step = 'Próximo passo · '
  const lines = content.split('\n')
  if (lines.length !== 3 || !lines[0].startsWith(prefix) || !lines[2].startsWith(step)) return null
  const title = lines[0].slice(prefix.length)
  const detail = lines[1]
  const action = lines[2].slice(step.length)
  if (!title.trim() || !detail.trim() || !action.trim() || title.length > 100 || detail.length > 550 || action.length > 220) return null
  // A revisão pede um novo responsável e prazo em vez de repetir o anterior.
  return { title, detail, action: kind === 'plan' ? '' : action }
}
