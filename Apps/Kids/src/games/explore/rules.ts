export const explorations = [
  'trilha-das-silabas', 'casa-das-rimas', 'cesto-das-coisas', 'antes-e-depois', 'mapa-dos-bichos',
] as const
export type Exploration = typeof explorations[number]

const levels = [
  [['bola', 'bo · la'], ['gato', 'ga · to'], ['uva', 'u · va']],
  [['cavalo', 'ca · va · lo'], ['banana', 'ba · na · na'], ['pato', 'pa · to']],
  [['elefante', 'e · le · fan · te'], ['macaco', 'ma · ca · co'], ['sapo', 'sa · po']],
] as const
// FA06 orienta brincar com sons. Os pares em português são escolhas locais,
// sujeitas a variação regional. Acertar pelo texto também é possível.
const rhymes = [
  ['gato', 'pato', 'ato'], ['bola', 'mola', 'ola'], ['coelho', 'espelho', 'elho'], ['casa', 'asa', 'asa'],
] as const
const categories = {
  animais: ['sapo', 'gato', 'cavalo', 'coelho'],
  alimentos: ['banana', 'uva', 'ovo', 'sorvete'],
  móveis: ['mesa', 'sofá', 'cama', 'cadeira'],
} as const
const stories = [
  ['semente', 'broto', 'flor'],
  ['ovo', 'ovo rachado', 'pintinho'],
  ['massa', 'bolo', 'bolo com vela', 'fatia de bolo'],
] as const
export type Picture = typeof levels[number][number][0] | typeof rhymes[number][0 | 1] |
  typeof categories[keyof typeof categories][number] | typeof stories[number][number] | 'ninho' | 'pássaro'

function shuffle<T>(items: readonly T[], random: () => number) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function challenges(game: Exploration, level: number, random = Math.random) {
  const n = level >= 3 ? 3 : level === 2 ? 2 : 1
  switch (game) {
    case 'trilha-das-silabas':
      return shuffle<typeof levels[number][number]>(levels[n - 1], random).map(([word, parts]) => ({
        mode: 'beats' as const, word, parts, count: parts.split(' · ').length,
      }))
    case 'casa-das-rimas':
      return shuffle(rhymes, random).slice(0, n + 1).map(([word, match, ending]) => ({
        mode: 'rhyme' as const, word, match, ending,
        options: shuffle([match, ...shuffle(rhymes.map(r => r[1]).filter(p => p !== match), random).slice(0, n)], random),
      }))
    case 'cesto-das-coisas':
      return shuffle(Object.keys(categories) as (keyof typeof categories)[], random).slice(0, 2).map(group => {
        const targets = shuffle<Picture>(categories[group], random).slice(0, n + 1)
        const others = Object.keys(categories).filter(g => g !== group)
          .flatMap(g => [...categories[g as keyof typeof categories]] as Picture[])
        return { mode: 'basket' as const, group, targets, options: shuffle([...targets, ...shuffle(others, random).slice(0, n)], random) }
      })
    case 'antes-e-depois': {
      const story = n === 3 ? stories[2] : shuffle(stories.slice(0, 2), random)[0]
      const placed = n === 1 ? 1 : 0
      const options = shuffle<Picture>(story.slice(placed), random)
      if (options.every((name, i) => name === story[i + placed])) options.reverse()
      return [{ mode: 'story' as const, story, placed, options }]
    }
    case 'mapa-dos-bichos': {
      const size = n + 1
      const start = random() < 0.5 ? 0 : size - 1
      const goal = size * size - 1 - start
      return [{ mode: 'map' as const, size, start, goal }]
    }
  }
}

export type Challenge = ReturnType<typeof challenges>[number]
export const arrows = ['Cima', 'Esquerda', 'Direita', 'Baixo'] as const
export type Arrow = typeof arrows[number]

export function step(position: number, size: number, direction: Arrow) {
  const column = position % size
  switch (direction) {
    case 'Cima': return position >= size ? position - size : position
    case 'Baixo': return position < size * (size - 1) ? position + size : position
    case 'Esquerda': return column > 0 ? position - 1 : position
    case 'Direita': return column < size - 1 ? position + 1 : position
  }
}

export function guide(position: number, size: number, goal: number): Arrow {
  if (position % size !== goal % size) return position % size > goal % size ? 'Esquerda' : 'Direita'
  return position > goal ? 'Cima' : 'Baixo'
}

export function initial(card: Challenge) {
  return {
    selected: [] as Picture[], beats: 0, position: card.mode === 'map' ? card.start : 0,
    solved: false, missed: false, feedback: '',
  }
}
export type State = ReturnType<typeof initial>
export type Move = Picture | Arrow | 'Bater' | 'Desfazer' | 'Conferir'

// Uma tarefa tem um resultado. A criança pode corrigir sem acumular erros por toques repetidos.
export function move(card: Challenge, state: State, action: Move): State {
  if (state.solved) return state
  const miss = (feedback: string) => ({ ...state, missed: true, feedback })
  const win = (feedback: string) => ({ ...state, solved: true, feedback })
  const picture = action as Picture
  switch (card.mode) {
    case 'beats': {
      if (action === 'Bater' && state.beats < 5) return { ...state, beats: state.beats + 1, feedback: '' }
      if (action === 'Desfazer' && state.beats) return { ...state, beats: state.beats - 1, feedback: '' }
      if (action !== 'Conferir' || !state.beats) return state
      if (state.beats === card.count) return win('Você encontrou o ritmo! ' + card.parts)
      return miss(state.beats < card.count ? 'Falta bater mais. Vamos tentar?' : 'Tem batida a mais. Use Desfazer.')
    }
    case 'rhyme':
      if (!card.options.some(p => p === picture)) return state
      return picture === card.match ? win('Rimou! ' + card.word + ' e ' + card.match + '.') :
        miss(card.word + ' e ' + picture + ' têm finais diferentes. Procure o som final de ' + card.word + '.')
    case 'basket':
    case 'story': {
      if (!card.options.includes(picture) || state.selected.includes(picture)) return state
      const selected = [...state.selected, picture]
      if (card.mode === 'basket' && !card.targets.includes(picture)) {
        const group = Object.entries(categories).find(([, values]) => values.some(value => value === picture))?.[0]
        return miss(picture + ' faz parte do grupo de ' + group + '. Aqui procuramos ' + card.group + '.')
      }
      if (card.mode === 'story' && card.story[card.placed + state.selected.length] !== picture)
        return miss('A parte “' + picture + '” vem depois. O que acontece antes?')
      const solved = selected.length === (card.mode === 'basket' ? card.targets.length : card.options.length)
      return { ...state, selected, solved, feedback: solved ?
        (card.mode === 'basket' ? 'Cesto completo! Você reuniu ' + card.group + '.' : 'Você contou a história! ' + card.story.join(', ') + '.') : 'Isso! Você escolheu ' + picture + '.' }
    }
    case 'map': {
      if (!arrows.some(a => a === action)) return state
      const position = step(state.position, card.size, action as Arrow)
      if (position === state.position) return state
      const solved = position === card.goal
      return { ...state, position, solved, feedback: solved ? 'O pássaro chegou ao ninho!' : '' }
    }
  }
}

export function isExploration(game: string): game is Exploration {
  return explorations.some(id => id === game)
}

export function instructions(card: Challenge, state: State) {
  switch (card.mode) {
    case 'beats':
      return {
        task: 'Bata uma vez para cada sílaba de ' + card.word + '.',
        clue: 'Fale devagar. ' + card.parts + '.',
        answer: 'Faça ' + card.count + ' batidas e toque em Conferir.',
      }
    case 'rhyme':
      return {
        task: 'O que rima com ' + card.word + '?',
        clue: 'Procure o mesmo som no fim. ' + card.ending + '.',
        answer: card.word + ' rima com ' + card.match + '.',
      }
    case 'basket':
      return {
        task: 'Coloque no cesto só os ' + card.group + '.',
        clue: { animais: 'O que se move por conta própria?', móveis: 'O que serve para mobiliar a casa?',
          alimentos: 'O que podemos comer?' }[card.group],
        answer: 'Escolha ' + card.targets.filter(p => !state.selected.includes(p)).join(' e ') + '.',
      }
    case 'story':
      return {
        task: 'Conte a história do começo ao fim.',
        clue: 'No final aparece ' + card.story[card.story.length - 1] + '.',
        answer: 'Agora escolha ' + card.story[card.placed + state.selected.length] + '.',
      }
    case 'map':
      return {
        task: 'Leve o pássaro até o ninho.',
        clue: 'Use uma seta para andar uma casa de cada vez.',
        answer: 'Use a seta ' + guide(state.position, card.size, card.goal) + '.',
      }
  }
}
