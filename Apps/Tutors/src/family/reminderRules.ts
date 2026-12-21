import type { Appointment, Overview } from './types'

export const defaults = { agenda: true, activity: false, pending: true }
export type Preferences = typeof defaults

export function preferencesForSession() {
  const profiles = new Map<string, Preferences>()
  return {
    get: (id: string) => ({ ...(profiles.get(id) ?? defaults) }),
    set: (id: string, value: Preferences) => profiles.set(id, { ...value }),
    retain: (ids: Set<string>) => {
      for (const key of profiles.keys()) if (!ids.has(key)) profiles.delete(key)
    },
  }
}

export function reminders(data: Pick<Overview,'attempts'|'appointments'|'next'>, flags: Preferences, now: Date) {
  const slots = new Map<string, Appointment>()
  for (const item of [...data.appointments, ...(data.next ? [data.next] : [])]) {
    if ((slots.get(item.id)?.version ?? 0) < item.version) slots.set(item.id, item)
  }
  const upcoming = [...slots.values()].filter(item =>
    item.state === 'planned' && Date.parse(item.startsAt) > +now)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const recent = data.attempts.some(item => Date.parse(item.playedAt) >= +today && Date.parse(item.playedAt) <= +now)
  return {
    agenda: flags.agenda && upcoming.some(item => Date.parse(item.startsAt) - +now <= 24 * 3600000),
    activity: flags.activity && recent,
    pending: flags.pending && upcoming.some(item => !item.confirmed),
  }
}
