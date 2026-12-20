import type { ImageSourcePropType } from 'react-native'
import palavrasData from '../../mockup-data/palavras.json'

const images: Record<string, ImageSourcePropType> = {
  'gato.png': require('../assets/images/palavras/gato.png'),
  'pato.png': require('../assets/images/palavras/pato.png'),
  'sapo.png': require('../assets/images/palavras/sapo.png'),
  'urso.png': require('../assets/images/palavras/urso.png'),
  'cavalo.png': require('../assets/images/palavras/cavalo.png'),
  'macaco.png': require('../assets/images/palavras/macaco.png'),
  'cachorro.png': require('../assets/images/palavras/cachorro.png'),
  'coelho.png': require('../assets/images/palavras/coelho.png'),
  'elefante.png': require('../assets/images/palavras/elefante.png'),
  'ovo.png': require('../assets/images/palavras/ovo.png'),
  'uva.png': require('../assets/images/palavras/uva.png'),
  'arroz.png': require('../assets/images/palavras/arroz.png'),
  'sorvete.png': require('../assets/images/palavras/sorvete.png'),
  'mesa.png': require('../assets/images/palavras/mesa.png'),
  'cama.png': require('../assets/images/palavras/cama.png'),
  'sofa.png': require('../assets/images/palavras/sofa.png'),
}

type Level = 1 | 2 | 3
type Source = {
  palavra: string
  imagem: string
  tipo: string
  letras?: string[]
  silabas?: string[]
  lacunas?: number[]
  opcoes?: string[]
}

function assemble(item: Source) {
  const imagem = images[item.imagem]
  const parts = item.silabas ?? item.letras
  if (!imagem || !parts || parts.join('') !== item.palavra) {
    throw new Error('As peças não formam a palavra ilustrada.')
  }
  const gaps = item.lacunas ?? parts.map((_, index) => index)
  const answer = gaps.map(index => parts[index])
  const options = item.opcoes ?? parts
  const instruction = item.tipo === 'completar' ? 'Complete a palavra.'
    : item.tipo === 'silabas' ? 'Junte as sílabas.' : 'Coloque as letras em ordem.'
  return { imagem, parts, gaps, answer, options, instruction, palavra: item.palavra }
}

export const palavrasService = {
  getWords(level: Level) {
    return Object.values(palavrasData.categorias)
      .flatMap(category => category[`nivel${level}`].map(assemble))
  },
}
