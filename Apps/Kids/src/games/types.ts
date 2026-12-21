import type { Exploration } from './explore/rules'

export type GameId =
  'igual-diferente' | 'cena-certa' | 'adivinha' | 'palavras' | 'memoria-auditiva' | 'monte-a-frase' | Exploration
export interface GameProps {
  game: GameId
  level: number
  speak: (text: string) => void
  onFinish: (correct: number, wrong: number) => void
}
