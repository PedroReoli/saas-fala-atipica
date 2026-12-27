export function lines(text: string) {
  const values = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (values.length > 6 || values.some((line) => line.length > 48 || /[\u0000-\u001f]/.test(line)))
    return null
  return values
}

export type Picture = keyof typeof import('../assets/pictograms').pictograms
export type Page = { text: string; picture?: Picture }
export type Custom = {
  phrases: Page[]
  story: Page[]
  tasks: string[]
  large: boolean
  manualVoice: boolean
}
export const empty: Custom = { phrases: [], tasks: [], story: [], large: false, manualVoice: false }

export const example: Page[] = [
  { text: 'Cheguei à casa de uma pessoa amiga.', picture: 'casa' },
  { text: 'Podemos escolher uma brincadeira.', picture: 'bola' },
  { text: 'Se eu quiser uma pausa, posso avisar.', picture: 'frase' },
  { text: 'Posso descansar ou olhar um livro.', picture: 'livro' },
]

// Nunca transferir a figura escolhida para outra mensagem ao excluir ou mover linhas.
export function illustrate(values: string[], previous: Page[]): Page[] {
  return values.map(text => ({ text, picture: previous.find(row => row.text === text)?.picture }))
}

export function vocabulary(phrases: Page[]) {
  const seen = new Set<Picture>()
  for (const { picture } of phrases) if (picture) seen.add(picture)
  return [...seen]
}

export function pictureName(key: Picture) {
  const accents: Partial<Record<Picture, string>> = {
    arvore: 'árvore', maca: 'maçã', passaro: 'pássaro', sofa: 'sofá',
    cena: 'paisagem', frase: 'balão de fala',
  }
  return accents[key] ?? key
}
