export const symbols = [
  'arroz', 'árvore', 'banana', 'bicicleta', 'bola', 'bolo', 'borboleta', 'cachorro', 'cadeira',
  'cama', 'casa', 'cavalo', 'cena', 'coelho', 'elefante', 'flor', 'frase', 'gato', 'livro',
  'maçã', 'macaco', 'mesa', 'ovo', 'pássaro', 'pato', 'sapo', 'sofá', 'sorvete', 'urso', 'uva',
]
export type Card = { symbol: string; phrase: string }
export const label = (symbol: string) => symbol === 'cena' ? 'paisagem' : symbol === 'frase' ? 'balão de fala' : symbol
export function picture(symbol: string) {
  if (!symbols.includes(symbol)) throw new Error('Selecione um símbolo do catálogo.')
  return '/assets/pictograms/' + symbol.normalize('NFD').replace(/\p{M}/gu, '') + '.png'
}

export function proposal(cards: Card[]) {
  if (cards.length < 1 || cards.length > 6) return ''
  const used = new Set<string>()
  for (const { symbol, phrase } of cards) {
    const key = phrase.trim().normalize().toLowerCase()
    if (!symbols.includes(symbol) || !key || phrase.length > 48 || /\p{Cc}/u.test(phrase) || used.has(key)) return ''
    used.add(key)
  }
  return ['Sugestão para Quero dizer. Na área do responsável, escolha Personalizar figuras e rotina.',
    ...cards.map(card => label(card.symbol) + ' → ' + card.phrase.trim())].join('\n')
}

export function appendBoard(current: string, suggestion: string) {
  const result = [current.trimEnd(), suggestion].filter(Boolean).join('\n\n')
  return suggestion && !current.includes(suggestion) && result.length <= 500 ? result : null
}
