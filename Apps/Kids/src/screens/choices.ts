import { pictograms } from '../assets/pictograms'
import type { ImageSourcePropType } from 'react-native'
import type { GameId } from '../games/types'

export const choices = {
  'igual-diferente': ['Igual ou Diferente', pictograms.bola, '#e3f2ff'],
  'cena-certa': ['Cena Certa', pictograms.cena, '#fdf4cc'],
  adivinha: ['Adivinha', pictograms.gato, '#e1f5de'],
  palavras: ['Palavras', pictograms.livro, '#f5e5fb'],
  'memoria-auditiva': ['Memória Auditiva', pictograms.passaro, '#ffebea'],
  'monte-a-frase': ['Monte a Frase', pictograms.frase, '#e3f2ff'],
  'trilha-das-silabas': ['Trilha das Sílabas', pictograms.elefante, '#e1f5de'],
  'casa-das-rimas': ['Casa das Rimas', pictograms.pato, '#fdf4cc'],
  'cesto-das-coisas': ['Cesto das Coisas', pictograms.uva, '#f5e5fb'],
  'antes-e-depois': ['Antes e Depois', pictograms.flor, '#ffebea'],
  'mapa-dos-bichos': ['Mapa dos Bichos', pictograms.arvore, '#e3f2ff'],
} as const satisfies Record<GameId, readonly [string, ImageSourcePropType, string]>
