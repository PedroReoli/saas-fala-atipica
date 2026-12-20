import type { ImageSourcePropType } from 'react-native'
import igualDiferenteData from '../../mockup-data/igual-diferente.json'

const images: Record<string, ImageSourcePropType> = {
  'casa.png': require('../assets/images/igual-diferente/casa.png'),
  'realistas/casa2.png': require('../assets/images/igual-diferente/realistas/casa2.png'),
  'realistas/casa3.png': require('../assets/images/igual-diferente/realistas/casa3.png'),
  'arvore-verde.png': require('../assets/images/igual-diferente/arvore-verde.png'),
  'realistas/arvore2.png': require('../assets/images/igual-diferente/realistas/arvore2.png'),
  'realistas/arvore3.png': require('../assets/images/igual-diferente/realistas/arvore3.png'),
  'bicicleta_vermelha.png': require('../assets/images/igual-diferente/bicicleta_vermelha.png'),
  'realistas/bicicleta2.png': require('../assets/images/igual-diferente/realistas/bicicleta2.png'),
  'realistas/bicicleta3.png': require('../assets/images/igual-diferente/realistas/bicicleta3.png'),
  'borboleta.png': require('../assets/images/igual-diferente/borboleta.png'),
  'realistas/borboleta2.png': require('../assets/images/igual-diferente/realistas/borboleta2.png'),
  'realistas/borboleta3.png': require('../assets/images/igual-diferente/realistas/borboleta3.png'),
}

type Level = 1 | 2 | 3
type ObjectSet = typeof igualDiferenteData.jogos.nivel1.objetos[number]

function pick<T>(values: T[]): T {
  return values[Math.floor(Math.random() * values.length)]
}

function picture(object: ObjectSet, variant: string) {
  const imagem = images[variant]
  if (!imagem) throw new Error('Imagem de comparação indisponível.')
  return { imagem, nome: object.nome, objetoId: object.id }
}

export const igualDiferenteService = {
  pair(level: Level | 'tudo', same: boolean) {
    const levels = igualDiferenteData.jogos
    const entries = level === 'tudo'
      ? Object.values(levels).flatMap(item => item.objetos)
      : levels[`nivel${level}`].objetos
    const objects = [...new Map(entries.map(item => [item.id, item])).values()]
    const first = pick(objects)
    const second = same ? first : pick(objects.filter(item => item.id !== first.id))
    const variant = pick(first.variacoes)
    return [
      picture(first, variant),
      picture(second, pick(second.variacoes.filter(file => file !== variant))),
    ] as const
  },
}
