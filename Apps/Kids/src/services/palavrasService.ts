import { pictograms } from '../assets/pictograms'
import type { ImageSourcePropType } from 'react-native'
import palavrasData from '../../mockup-data/palavras.json'

const images: Record<string, ImageSourcePropType> = {
  'gato.png': pictograms.gato,
  'pato.png': pictograms.pato,
  'sapo.png': pictograms.sapo,
  'urso.png': pictograms.urso,
  'cavalo.png': pictograms.cavalo,
  'macaco.png': pictograms.macaco,
  'cachorro.png': pictograms.cachorro,
  'coelho.png': pictograms.coelho,
  'elefante.png': pictograms.elefante,
  'ovo.png': pictograms.ovo,
  'uva.png': pictograms.uva,
  'arroz.png': pictograms.arroz,
  'sorvete.png': pictograms.sorvete,
  'mesa.png': pictograms.mesa,
  'cama.png': pictograms.cama,
  'sofa.png': pictograms.sofa,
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
