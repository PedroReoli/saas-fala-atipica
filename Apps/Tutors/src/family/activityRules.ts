import type { Appointment, Attempt, Report } from './types'

const games = new Map([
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

export function gameName(game: string) {
  return games.get(game) ?? 'Atividade do Kids'
}

export function rounds(count: number) {
  return count === 1 ? '1 rodada' : count + ' rodadas'
}

export function duration(seconds: number) {
  if (seconds < 60) return seconds + ' s'
  return Math.floor(seconds / 60) + ' min' + (seconds % 60 ? ' ' + seconds % 60 + ' s' : '')
}

function midnight(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset)
}

// Contamos dias de calendário no aparelho. Uma mudança de fuso pode encurtar ou alongar um dia.
export function activityWindow(attempts: Attempt[], total: number, now: Date) {
  const history = [...attempts].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt)).slice(0, 100)
  const days = Array.from({ length: 7 }, (_, i) => ({ date: midnight(now, i - 6), count: 0 }))
  const weekGames = new Map<string, { game: string; count: number; seconds: number }>()
  for (const attempt of history) {
    const played = midnight(new Date(attempt.playedAt))
    const day = days.find(item => item.date.getTime() === played.getTime())
    if (!day) continue
    day.count++
    const item = weekGames.get(attempt.game) ?? { game: attempt.game, count: 0, seconds: 0 }
    item.count++
    item.seconds += attempt.seconds
    weekGames.set(attempt.game, item)
  }
  const oldest = history[history.length - 1]
  const partial = (from: Date) => total > history.length && (!oldest || Date.parse(oldest.playedAt) >= from.getTime())
  const visibleDays = days.map(day => ({
    ...day, incomplete: partial(day.date),
  }))
  return {
    games: [...weekGames.values()],
    days: visibleDays, history, today: days[6].count,
    week: days.reduce((sum, day) => sum + day.count, 0),
    partialWeek: partial(days[0].date), partialToday: partial(days[6].date),
  }
}

export function latestGuidance(reports: Report[]) {
  return reports.reduce<Report | null>((current, report) => {
    if (!report.guidance?.trim()) return current
    return !current || Date.parse(report.updatedAt) > Date.parse(current.updatedAt) ? report : current
  }, null)
}

export function appointmentInfo(item: Appointment, now: Date) {
  if (item.state === 'cancelled') return { label: 'Cancelado', canConfirm: false }
  if (item.state === 'finished') return { label: 'Concluído', canConfirm: false }
  if (item.state === 'started') return { label: 'Em andamento', canConfirm: false }
  if (Date.parse(item.startsAt) <= now.getTime()) return { label: 'Horário previsto já passou', canConfirm: false }
  if (item.confirmed) return { label: 'Presença confirmada', canConfirm: false }
  return { label: item.version > 1 ? 'Novo horário. Confirme novamente.' : 'Aguarda confirmação', canConfirm: true }
}

export function agenda(items: Appointment[], next: Appointment | null, now: Date) {
  const byId = new Map(items.map(item => [item.id, item]))
  if (next && (byId.get(next.id)?.version ?? 0) < next.version) byId.set(next.id, next)
  const ordered = [...byId.values()].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
  const upcoming = ordered.filter(item => item.state === 'planned' && Date.parse(item.startsAt) > now.getTime())
  const started = ordered.filter(item => item.state === 'started')
  const cancelled = ordered.filter(item => item.state === 'cancelled' && Date.parse(item.startsAt) > now.getTime())
  const earlier = ordered.filter(item => item.state !== 'started' && (item.state === 'finished' ||
    Date.parse(item.startsAt) <= now.getTime())).reverse()
  return { upcoming, started, cancelled, earlier }
}

const questions = new Map([
  ['igual-diferente', 'Que detalhe chamou a atenção quando vocês compararam as figuras?'],
  ['cena-certa', 'Qual parte da cena vocês gostariam de representar juntos?'],
  ['adivinha', 'Que pista ajudou a descobrir a figura?'],
  ['palavras', 'Que palavra do jogo vocês encontraram em casa?'],
  ['memoria-auditiva', 'Qual som vocês gostariam de ouvir outra vez?'],
  ['monte-a-frase', 'Que outra história vocês poderiam contar com a mesma cena?'],
  ['trilha-das-silabas', 'Qual palavra vocês gostariam de dividir em pedacinhos?'],
  ['casa-das-rimas', 'Que palavras com sons parecidos vocês lembram?'],
  ['cesto-das-coisas', 'Que objetos da casa vocês colocariam no mesmo cesto?'],
  ['antes-e-depois', 'O que vocês fizeram antes de brincar? E depois?'],
  ['mapa-dos-bichos', 'Qual bicho vocês gostariam de procurar de novo?'],
])

export function conversation(game: string) {
  return questions.get(game) ?? 'Que parte da brincadeira vocês gostariam de repetir?'
}
