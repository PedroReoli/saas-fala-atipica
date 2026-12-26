import { pictograms } from '../../assets/pictograms'
import type { ImageSourcePropType } from 'react-native'
import { cenaCertaService } from '../../services/cenaCertaService'
import type { CardName } from './rules'

export const cards: Record<CardName, ImageSourcePropType> = {
  Bola: pictograms.bola,
  Gato: pictograms.gato,
  Casa: pictograms.casa,
  Uva: pictograms.uva,
}

// A sequência corresponde aos blocos de makeSentence. Reutilize a mesma foto e contexto.
const catalog = [...cenaCertaService.getNivel(2).itens, ...cenaCertaService.getNivel(3).itens]
export const scenes = ['n2_02', 'n2_04', 'n2_03', 'n2_01', 'n3_01', 'n3_03', 'n3_04', 'n3_02'].map(id => {
  const scene = catalog.find(item => item.id === id)
  if (!scene) throw new Error('Cena da frase indisponível.')
  return { source: scene.imagem, description: scene.descricao, context: 'contexto' in scene && typeof scene.contexto === 'string' ? scene.contexto : '' }
})
