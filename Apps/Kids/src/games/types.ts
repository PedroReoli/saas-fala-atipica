export type GameId =
  'igual-diferente' | 'cena-certa' | 'adivinha' | 'palavras' | 'memoria-auditiva' | 'monte-a-frase'
export interface GameProps {
  game: GameId
  level: number
  speak: (text: string) => void
  onFinish: (correct: number, wrong: number) => void
}
