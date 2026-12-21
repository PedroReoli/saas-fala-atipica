import type { GameId } from '../games/types'

export type Preferences = { sound: boolean; calm: boolean; slow: boolean; level: number }
export const defaults: Preferences = { sound: true, calm: false, slow: false, level: 1 }

export function readSettings(value: unknown): Preferences {
  if (!value || typeof value !== 'object') throw Error('Preferências inválidas.')
  const { sound, calm, slow, level } = value as Partial<Preferences>
  if (typeof sound !== 'boolean' || typeof calm !== 'boolean' || typeof slow !== 'boolean' ||
    typeof level !== 'number' || ![1, 2, 3].includes(level)) throw Error('Preferências inválidas.')
  return { sound, calm, slow, level }
}

export function orderGames(ids: GameId[], suggested: GameId[]) {
  return [...ids.filter(id => suggested.includes(id)), ...ids.filter(id => !suggested.includes(id))]
}
