import type { ImageSourcePropType } from 'react-native'
import type { GameId } from '../types'
import { adivinhaService } from '../../services/adivinhaService'
import { cenaCertaService } from '../../services/cenaCertaService'
import { igualDiferenteService } from '../../services/igualDiferenteService'
import { palavrasService } from '../../services/palavrasService'

type Picture = { imagem: ImageSourcePropType; nome: string }
type Word = ReturnType<typeof palavrasService.getWords>[number]

export type Challenge = {
  pictures: Picture[]
  prompt: string
  choices: string[]
  answer: string[]
  clue: string
  explanation?: string
  solution: string
  word?: Word
}

function shuffle<T>(source: T[]) {
  const result = [...source]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function alternatives(answer: string, options: string[], count: number) {
  const others = shuffle(options.filter(option => option !== answer))
  return shuffle([answer, ...others.slice(0, count - 1)])
}

export function rounds(game: GameId, difficulty: number): Challenge[] {
  const level = difficulty >= 3 ? 3 : difficulty === 2 ? 2 : 1
  switch (game) {
    case 'igual-diferente':
      return shuffle([true, false, Math.random() < 0.5]).map(same => {
        const pictures = igualDiferenteService.pair(level, same)
        const solution = pictures[0].objetoId === pictures[1].objetoId ? 'Igual' : 'Diferente'
        return {
          pictures: [...pictures],
          prompt: 'As duas figuras têm o mesmo nome?',
          choices: ['Igual', 'Diferente'],
          answer: [solution],
          clue: 'Pense no nome de cada figura. A cor e o tamanho podem mudar.',
          solution,
          explanation: solution === 'Igual'
            ? 'Igual! Nas duas figuras vemos ' + pictures[0].nome.toLowerCase() + '.'
            : 'Diferente! ' + pictures[0].nome + ' e ' + pictures[1].nome.toLowerCase() + '.',
        }
      })
    case 'cena-certa':
      return shuffle(cenaCertaService.getNivel(level).itens).slice(0, 3).map(scene => ({
        pictures: [{ imagem: scene.imagem, nome: scene.descricao }],
        prompt: 'contexto' in scene
          ? scene.contexto + ' Qual frase combina com a cena?'
          : 'Qual frase combina com a cena?',
        choices: alternatives(scene.fraseCerta, scene.frasesErradas, level === 1 ? 2 : 3),
        answer: [scene.fraseCerta],
        clue: ['Veja onde está cada um.', 'Olhe o que está acontecendo.', 'Quem recebe a ação?'][level - 1],
        solution: scene.fraseCerta,
      }))
    case 'adivinha': {
      // Alternativas dão apoio para reconhecer a figura. A nomeação espontânea
      // exigiria outra observação, fora desta rodada (matriz pedagógica em .docs/references).
      const objects = adivinhaService.getCategorias().flatMap(category => category.itens)
      return shuffle(objects).slice(0, 3).map(item => ({
        pictures: [item],
        prompt: 'O que aparece no desenho?',
        choices: alternatives(item.nome, item.alternativas, level + 1),
        answer: [item.nome],
        clue: `Começa com a letra ${item.nome[0]}.`,
        solution: item.nome,
      }))
    }
    case 'palavras':
      return shuffle(palavrasService.getWords(level)).slice(0, 3).map(word => ({
        pictures: [{ imagem: word.imagem, nome: word.palavra }],
        prompt: word.instruction,
        choices: shuffle(word.options),
        answer: word.answer,
        clue: `A primeira peça é ${word.answer[0]}.`,
        solution: word.palavra,
        word,
      }))
    default:
      throw new Error('Escolha uma atividade de comparação, cena, adivinhação ou palavras.')
  }
}

export function buildWord(round: Challenge, selected: number[]) {
  const word = round.word
  if (!word) throw new Error('Esta atividade não usa peças.')
  const pieces = [...word.parts]
  word.gaps.forEach((slot, i) => {
    pieces[slot] = round.choices[selected[i]] ?? '_'
  })
  return pieces.join(' ')
}
