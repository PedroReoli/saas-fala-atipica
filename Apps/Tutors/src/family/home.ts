import type { Appointment, Message } from './types'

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
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset * 7 + index)
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
    const visits = items.filter(item => item.state !== 'cancelled' &&
      Date.parse(item.startsAt) >= +date && Date.parse(item.startsAt) < +end)
    return { date, visits }
  })
}
