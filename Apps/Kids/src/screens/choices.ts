import type { ImageSourcePropType } from 'react-native'
import type { GameId } from '../games/types'

export const choices = {
  'igual-diferente': ['Igual ou Diferente', require('../assets/images/adivinha/bola.png'), '#e3f2ff'],
  'cena-certa': ['Cena Certa', require('../assets/images/cena-certa/menina_pula_corda.png'), '#fdf4cc'],
  adivinha: ['Adivinha', require('../assets/images/adivinha/gato.png'), '#e1f5de'],
  palavras: ['Palavras', require('../assets/images/adivinha/livro.png'), '#f5e5fb'],
  'memoria-auditiva': ['Memória Auditiva', require('../assets/images/adivinha/passaro.png'), '#ffebea'],
  'monte-a-frase': ['Monte a Frase', require('../assets/images/cena-certa/menino_chuta_bola.png'), '#e3f2ff'],
  'trilha-das-silabas': ['Trilha das Sílabas', require('../assets/images/palavras/elefante.png'), '#e1f5de'],
  'casa-das-rimas': ['Casa das Rimas', require('../assets/images/palavras/pato.png'), '#fdf4cc'],
  'cesto-das-coisas': ['Cesto das Coisas', require('../assets/images/palavras/uva.png'), '#f5e5fb'],
  'antes-e-depois': ['Antes e Depois', require('../assets/images/igual-diferente/flor.png'), '#ffebea'],
  'mapa-dos-bichos': ['Mapa dos Bichos', require('../assets/images/igual-diferente/arvore-verde.png'), '#e3f2ff'],
} as const satisfies Record<GameId, readonly [string, ImageSourcePropType, string]>
