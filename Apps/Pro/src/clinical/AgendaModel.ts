import type { Appointment, Client } from './client'

export type Slot = { startsAt: string; durationMinutes: number }
export type Change =
  | { action: 'create'; slot: Slot }
  | { action: 'reschedule'; previous: Appointment; slot: Slot }
  | { action: 'start' | 'finish' | 'cancel'; previous: Appointment }

export function localInput(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export function localSlot(value: string, minutes: string): Slot | null {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) || !/^\d{1,3}$/.test(minutes)) return null
  const durationMinutes = Number(minutes)
  if (durationMinutes < 5 || durationMinutes > 240) return null
  const start = new Date(value)
  if (!Number.isFinite(start.getTime()) || localInput(start) !== value) return null
  // Durante o retorno do horário de verão a mesma hora pode indicar dois instantes.
  const tomorrow = new Date(start)
  tomorrow.setDate(start.getDate() + 1)
  const extra = tomorrow.getTimezoneOffset() - start.getTimezoneOffset()
  if (extra > 0 && localInput(new Date(start.getTime() + extra * 60000)) === value) return null
  const end = new Date(start.getTime() + durationMinutes * 60000)
  if (start.getUTCFullYear() < 1 || end.getUTCFullYear() > 9999) return null
  return { startsAt: start.toISOString(), durationMinutes }
}

export const stateNames = {
  planned: 'Agendado', started: 'Em atendimento', finished: 'Concluído', cancelled: 'Cancelado',
}

export function orderedVisits(items: Appointment[], now: number) {
  const priority = (item: Appointment) => {
    if (item.state === 'started') return 0
    if (item.state === 'planned') return Date.parse(item.endsAt) > now ? 1 : 2
    return 3
  }
  return [...items].sort((a, b) =>
    priority(a) - priority(b) || (Date.parse(a.startsAt) - Date.parse(b.startsAt)) * (priority(a) < 2 ? 1 : -1))
}

export class ReceiptError extends Error {}

export async function writeVisit(
  client: Pick<Client, 'request' | 'user'>,
  childId: string,
  change: Change,
  decode: (input: unknown) => Appointment,
) {
  const previous = 'previous' in change ? change.previous : undefined
  const safeId = /^[\w-]{1,128}$/
  if (!safeId.test(childId) || (previous && !safeId.test(previous.id))) {
    throw new ReceiptError('Identificador de agenda inválido.')
  }
  if (previous && (previous.childId !== childId || previous.proId !== client.user.id ||
    previous.state !== (change.action === 'finish' ? 'started' : 'planned'))) {
    throw new ReceiptError('Confira o paciente e a situação do atendimento.')
  }
  const slot = 'slot' in change ? change.slot : change.previous
  const path = '/children/' + encodeURIComponent(childId) + '/appointments'
  const body = previous ? {
    action: change.action, version: previous.version, ...('slot' in change ? change.slot : {}),
  } : { startsAt: slot.startsAt, durationMinutes: slot.durationMinutes }
  const raw = previous
    ? await client.request<unknown>(path + '/' + encodeURIComponent(previous.id), 'PATCH', body)
    : await client.request<unknown>(path, 'POST', body)
  const receipt = decode(raw)
  if (!safeId.test(receipt.id)) throw new ReceiptError('Identificador de agenda inválido.')
  const expected = {
    id: previous?.id ?? receipt.id,
    childId, proId: client.user.id,
    startsAt: slot.startsAt,
    endsAt: new Date(Date.parse(slot.startsAt) + slot.durationMinutes * 60000).toISOString(),
    durationMinutes: slot.durationMinutes,
    version: (previous?.version ?? 0) + 1,
    confirmed: change.action === 'reschedule' ? false : previous?.confirmed ?? false,
    state: ({ create: 'planned', reschedule: 'planned', start: 'started', finish: 'finished', cancel: 'cancelled' } as const)[change.action],
  }
  function check(row: Appointment) {
    if ((Object.keys(expected) as (keyof typeof expected)[]).some(key => row[key] !== expected[key])) {
      throw new ReceiptError('O atendimento retornado não corresponde à alteração.')
    }
  }
  check(receipt)
  // A leitura posterior impede anunciar sucesso se o registro mudou antes da confirmação.
  const persisted = decode(await client.request<unknown>(path + '/' + encodeURIComponent(receipt.id)))
  check(persisted)
  return persisted
}

// Repete a hora civil no calendário local. localSlot ainda rejeita horas ambíguas ou inexistentes.
export function nextWeek(iso: string) {
  const civil = new Date(localInput(new Date(iso)) + ':00.000Z')
  civil.setUTCDate(civil.getUTCDate() + 7)
  return civil.toISOString().slice(0, 16)
}
