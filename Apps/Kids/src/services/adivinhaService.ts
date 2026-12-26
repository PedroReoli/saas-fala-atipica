import { pictograms } from '../assets/pictograms'
import type { ImageSourcePropType } from 'react-native'
import adivinhaData from '../../mockup-data/adivinha.json'

const images: Record<string, ImageSourcePropType> = {
  'cachorro.png': pictograms.cachorro,
  'gato.png': pictograms.gato,
  'passaro.png': pictograms.passaro,
  'banana.png': pictograms.banana,
  'maca.png': pictograms.maca,
  'bola.png': pictograms.bola,
}

// As alternativas são nomes falados e escritos. Só a figura central requer imagem.
const categories = adivinhaData.categorias.map(category => ({
  ...category,
  itens: category.itens.map(item => {
    const imagem = images[item.imagem]
    if (!imagem) throw new Error('Imagem de adivinhação indisponível.')
    return {
      id: item.id, nome: item.nome, imagem,
      alternativas: item.alternativas.map(({ nome }) => nome),
    }
  }),
}))

export const adivinhaService = {
  getCategorias: () => categories,
  getCategoria: (id: string) => categories.find(category => category.id === id),
}
