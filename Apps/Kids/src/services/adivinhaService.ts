import type { ImageSourcePropType } from 'react-native'
import adivinhaData from '../../mockup-data/adivinha.json'

const images: Record<string, ImageSourcePropType> = {
  'cachorro.png': require('../assets/images/adivinha/cachorro.png'),
  'gato.png': require('../assets/images/adivinha/gato.png'),
  'passaro.png': require('../assets/images/adivinha/passaro.png'),
  'banana.png': require('../assets/images/adivinha/banana.png'),
  'maca.png': require('../assets/images/adivinha/maca.png'),
  'bola.png': require('../assets/images/adivinha/bola.png'),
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
