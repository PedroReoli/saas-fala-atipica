import { z } from 'zod'
import type { Client } from './client'

const id = z.string().regex(/^[\w-]{1,128}$/)
const content = z.strictObject({
  summary: z.string().trim().min(1).max(4000),
  guidance: z.string().trim().min(1).max(2000).nullable(),
})
const report = content.extend({
  id,
  appointmentId: id,
  childId: id,
  proId: id,
  tutorId: id.nullable(),
  version: z.int().positive(),
  updatedAt: z.iso.datetime(),
})
export type Report = z.infer<typeof report>
export type Draft = { summary: string; guidance: string; reason: string }
export type Change =
  | { action: 'create'; draft: Draft }
  | { action: 'correct'; draft: Draft; current: Report }
  | { action: 'share'; tutorId: string; current: Report }
  | { action: 'revoke'; current: Report }

type Context = { client: Client; childId: string; appointmentId: string }

function resource(ctx: Context) {
  return '/children/' + id.parse(ctx.childId) + '/reports'
}

function authorized(ctx: Context, data: unknown) {
  const row = report.parse(data)
  if (row.childId !== ctx.childId || row.proId !== ctx.client.user.id) throw Error('Relatório fora de contexto.')
  return row
}

export async function readReports(ctx: Context) {
  const path = resource(ctx)
  const items = (await ctx.client.list<unknown>(path)).map((item) => authorized(ctx, item))
  if (new Set(items.map((row) => row.appointmentId)).size !== items.length) throw Error('Lista inconsistente.')
  const found = items.find((item) => item.appointmentId === ctx.appointmentId)
  const others = items.filter((item) => item !== found)
  if (!found) return { others, current: null }
  const current = authorized(ctx, await ctx.client.request<unknown>(path + '/' + found.id))
  if (current.appointmentId !== ctx.appointmentId || current.id !== found.id || current.version < found.version) {
    throw Error('Detalhe inconsistente.')
  }
  return { current, others }
}

export async function saveReport(ctx: Context, change: Change) {
  const previous = 'current' in change ? authorized(ctx, change.current) : null
  if (previous && previous.appointmentId !== ctx.appointmentId) throw Error('Atendimento incorreto.')
  const terms =
    'draft' in change
      ? content.parse({ summary: change.draft.summary, guidance: change.draft.guidance.trim() || null })
      : change.current
  const { summary, guidance } = terms
  const tutorId = change.action === 'share' ? id.parse(change.tutorId) : null
  const body =
    change.action === 'create'
      ? { appointmentId: id.parse(ctx.appointmentId), summary, guidance: guidance ?? undefined }
      : {
          action: change.action,
          version: change.current.version,
          ...(change.action === 'correct' && {
            summary,
            guidance: guidance ?? undefined,
            reason: z.string().trim().min(1).max(300).parse(change.draft.reason),
          }),
          ...(change.action === 'share' && { tutorId }),
        }
  const path = resource(ctx) + (previous ? '/' + previous.id : '')
  const response = await ctx.client.request<unknown>(path, previous ? 'PATCH' : 'POST', body)
  const saved = authorized(ctx, response)
  if (
    saved.appointmentId !== ctx.appointmentId ||
    saved.tutorId !== tutorId ||
    saved.version !== (previous?.version ?? 0) + 1 ||
    (previous && saved.id !== previous.id) ||
    saved.summary !== summary ||
    saved.guidance !== guidance
  ) {
    throw Error('O retorno não confirma a alteração.')
  }
  const confirmation = authorized(ctx, await ctx.client.request<unknown>(resource(ctx) + '/' + saved.id))
  if (JSON.stringify(confirmation) !== JSON.stringify(saved)) throw Error('Reabra a versão atual do relatório.')
  return saved
}

export async function printableReport(ctx: Context, expected: Report) {
  const selected = authorized(ctx, expected)
  if (selected.appointmentId !== ctx.appointmentId) throw Error('Atendimento incorreto.')
  const fresh = authorized(ctx, await ctx.client.request<unknown>(resource(ctx) + '/' + selected.id))
  if (JSON.stringify(fresh) !== JSON.stringify(selected)) throw Error('Reabra a versão atual do relatório.')
  return { summary: fresh.summary, guidance: fresh.guidance, version: fresh.version }
}
