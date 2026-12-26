import type { Appointment, Message, Report } from './types'

export const prompts = [
  ['Uma escolha', 'Como a criança mostrou o que queria?'],
  ['Uma conquista', 'Que momento vocês gostariam de celebrar?'],
  ['Uma pausa', 'O que ajudou a tornar o momento mais confortável?'],
  ['Atividade em casa', 'O que vocês fizeram e como a criança participou?'],
] as const

export function journalPrefix(title: string) {
  return 'Diário de casa · ' + title + '\n'
}

export function isEntry(item: Message, author: string) {
  return item.senderId === author && prompts.some(([title]) => {
    const prefix = journalPrefix(title)
    return item.text.startsWith(prefix) && item.text.slice(prefix.length).trim().length > 0
  })
}

export function validMessage(text: string) {
  return !!text.trim() && !prompts.some(([title]) => journalPrefix(title).trim() === text.trim())
}

export function calendar(items: Appointment[], now: Date, offset: number) {
  const days = Array.from({ length: 7 }, (_, index) => ({
    date: new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset * 7 + index),
    visits: [] as Appointment[],
  }))
  const byDay = new Map(days.map(day => [civilDay(day.date), day.visits]))
  for (const item of items) {
    if (item.state !== 'cancelled') byDay.get(civilDay(new Date(item.startsAt)))?.push(item)
  }
  for (const day of days) day.visits.sort((a,b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
  return days
}

export function civilDay(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function weeklyCare(visits: Appointment[], reports: Report[], start: Date, now: Date) {
  const within = (iso: string) => Date.parse(iso) >= +start && Date.parse(iso) <= +now
  return {
    finished: visits.filter(v => v.state === 'finished' && within(v.startsAt)).length,
    guidance: reports.filter(r => r.guidance?.trim() && within(r.updatedAt)).length,
  }
}

function searchable(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function filterGuides(reports: Report[], author: string, query: string) {
  const needle = searchable(query)
  return reports.filter(report => (!author || author === report.proId) &&
    report.guidance?.trim() && searchable(report.guidance).includes(needle))
}
