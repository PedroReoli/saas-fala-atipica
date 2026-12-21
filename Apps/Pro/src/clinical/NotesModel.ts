import { z } from 'zod'
import type { Appointment, Client } from './client'

const note = z.strictObject({
  appointmentId: z.string().min(1),
  authorId: z.string().min(1),
  text: z.string().min(1).max(8000),
  version: z.int().positive(),
  reason: z.string().min(1).max(300).nullable(),
  createdAt: z.iso.datetime(),
})
export type Note = z.infer<typeof note>
export type Draft = { text: string; reason: string; version: number }
type RecordKey = Pick<Appointment, 'id' | 'childId' | 'proId'>

function path(record: RecordKey) {
  return (
    '/children/' +
    encodeURIComponent(record.childId) +
    '/appointments/' +
    encodeURIComponent(record.id) +
    '/notes'
  )
}

export async function readNotes(client: Client, record: RecordKey): Promise<Note[]> {
  const rows = z.array(note).parse(await client.list<unknown>(path(record)))
  if (
    rows.some(
      (row, index) =>
        row.appointmentId !== record.id ||
        row.authorId !== record.proId ||
        row.version !== rows.length - index ||
        (row.version === 1) !== (row.reason === null),
    )
  )
    throw new Error('Histórico inconsistente.')
  return rows
}

export function draftFor(current?: Note): Draft {
  return { version: current?.version ?? 0, text: current?.text ?? '', reason: '' }
}

function matches(row: Note, draft: Draft) {
  return (
    row.version === draft.version + 1 &&
    row.text === draft.text.trim() &&
    row.reason === (draft.version ? draft.reason.trim() : null)
  )
}

// Uma resposta perdida pode ter ocorrido depois da gravação. Conferir antes de repetir.
export function reconcile(history: Note[], draft: Draft) {
  const latest = history[0]
  if ((latest?.version ?? 0) < draft.version) throw new Error('Histórico desatualizado.')
  if (!latest || latest.version === draft.version) return 'unchanged'
  return matches(latest, draft) ? 'confirmed' : 'conflict'
}

export async function saveNote(client: Client, record: RecordKey, draft: Draft) {
  const text = draft.text.trim()
  const reason = draft.reason.trim()
  if (!text || text.length > 8000 || (draft.version && (!reason || reason.length > 300))) {
    throw new Error('Confira o texto e o motivo da correção.')
  }
  const body = draft.version ? { version: draft.version, text, reason } : { version: 0, text }
  const receipt = note.parse(await client.request<unknown>(path(record), 'POST', body))
  if (receipt.appointmentId !== record.id || receipt.authorId !== record.proId || !matches(receipt, draft)) {
    throw new Error('Resposta da gravação inconsistente.')
  }
  const history = await readNotes(client, record)
  if (!history.some((row) => matches(row, draft) && row.createdAt === receipt.createdAt)) {
    throw new Error('Gravação sem confirmação no histórico.')
  }
  return history
}
