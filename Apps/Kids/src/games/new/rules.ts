function shuffle<T>(items: T[], random: () => number) {
  const list = [...items]
  for (let end = list.length - 1; end > 0; end--) {
    const index = Math.floor(random() * (end + 1))
    const tail = list[end]
    list[end] = list[index]
    list[index] = tail
  }
  return list
}

export function makeDeck(level: number, random = Math.random) {
  const count = level <= 1 ? 2 : level === 2 ? 3 : 4
  const pairs = shuffle(['Bola', 'Gato', 'Casa', 'Uva'] as const, random).slice(0, count)
  return shuffle([...pairs, ...pairs], random)
}

export type CardName = ReturnType<typeof makeDeck>[number]

export type Memory = {
  deck: CardName[]
  open: number[]
  found: number[]
  wrong: number
  retrying: boolean
}

export function startMemory(level: number): Memory {
  return { deck: makeDeck(level), open: [], found: [], wrong: 0, retrying: false }
}

// A imagem também resolve o par. FA02 orienta manter o resultado ligado à tarefa,
// sem usá-lo como medida isolada de memória auditiva ou desenvolvimento da fala.
export function flip(state: Memory, index: number): Memory {
  const { deck, open, found, wrong, retrying } = state
  if (!deck[index] || open.length === 2 || open.includes(index) || found.includes(index)) return state
  if (!open.length) return { ...state, open: [index] }
  if (deck[open[0]] !== deck[index]) return { ...state, open: [...open, index], retrying: true }
  return {
    ...state, open: [], found: [...found, ...open, index],
    wrong: wrong + Number(retrying), retrying: false,
  }
}

export function pairHint({ deck, open, found }: Memory) {
  const start = open[0] ?? deck.findIndex((_, index) => !found.includes(index))
  if (start === -1 || open.length === 2) return []
  return [start, deck.findIndex((word, index) => index !== start && word === deck[start])]
}

const sentences = [
  ['O menino', 'chuta', 'a bola'],
  ['A menina', 'pula', 'corda'],
  ['O cachorro', 'corre', 'no parque'],
  ['A menina', 'empurra', 'o carrinho'],
  ['O menino', 'dá', 'uma maçã', 'à professora'],
  ['O pai', 'lê', 'um livro', 'para a criança'],
  ['A avó', 'entrega', 'um presente', 'ao neto'],
  ['A menina', 'mostra', 'o desenho', 'à mãe'],
]

export function makeSentence(level: number, random = Math.random) {
  const firstScene = level <= 1 ? 0 : level === 2 ? 2 : 4
  const scene = firstScene + Math.floor(random() * (level >= 3 ? 4 : 2))
  const [subject, ...rest] = sentences[scene]
  const blocks = level <= 1 ? [subject, ...rest] : [...subject.split(' '), ...rest]
  const order = shuffle(blocks.map((_, index) => index), random)
  if (order.every((value, index) => value === index)) order.reverse()
  return { scene, blocks, order, next: 0, wrong: 0, retrying: false }
}

export type Sentence = ReturnType<typeof makeSentence>

// Cada posição recebe um resultado. Repetir a tentativa no mesmo bloco não acumula erros.
export function place(state: Sentence, index: number): Sentence {
  if (index < state.next || !state.blocks[index]) return state
  if (index !== state.next) return { ...state, retrying: true }
  return { ...state, next: index + 1, wrong: state.wrong + Number(state.retrying), retrying: false }
}
