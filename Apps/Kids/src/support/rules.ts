export const routines = [
  ['Lavar as mãos', 'Molhar as mãos', 'Passar sabão', 'Esfregar as mãos', 'Enxaguar', 'Secar'],
  ['Hora de brincar', 'Escolher um brinquedo', 'Brincar', 'Guardar o brinquedo', 'Descansar'],
  ['Hora de dormir', 'Vestir o pijama', 'Escovar os dentes', 'Ouvir uma história', 'Dormir'],
] as const

export function step(current: number, length: number, direction: -1 | 1) {
  return Math.max(0, Math.min(length, current + direction))
}

export type Pace = { level: number; streak: number }
// A round is complete only after local persistence. Never rate speed.
export function adjust(current: Pace, correct: number, wrong: number): Pace {
  if (wrong >= 2) return { level: Math.max(1, current.level - 1), streak: 0 }
  if (wrong || correct < 1) return { level: current.level, streak: 0 }
  if (current.streak >= 1) return { level: Math.min(3, current.level + 1), streak: 0 }
  return { level: current.level, streak: 1 }
}
