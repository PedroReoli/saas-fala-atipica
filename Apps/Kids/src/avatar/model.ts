export const tones = ['#ffdfc7', '#f5bc8c', '#d9905a', '#ac623f', '#80442d', '#542c24']
export const dyes = ['#292039', '#633822', '#b65732', '#f2b943', '#7555c7', '#137b82']
export const shirts = ['#1461ba', '#00806f', '#cb4163', '#e17c21', '#7750bf', '#334268']
export const skies = ['#cdf2ff', '#fff0b4', '#c6f6df', '#fbd6da', '#eae0ff', '#f4f6fa']
export const parts = {
  tone: ['Pêssego', 'Mel', 'Caramelo', 'Canela', 'Cacau', 'Café'],
  hair: ['Curto', 'Cachos', 'Coques', 'Longo', 'Franja', 'Sem cabelo', 'Tranças', 'Crespo', 'Topete'],
  dye: ['Preto', 'Castanho', 'Ruivo', 'Loiro', 'Violeta', 'Turquesa'],
  eyes: ['Atento', 'Sorrindo', 'Piscando'],
  mouth: ['Sorriso', 'Alegria', 'Tranquilo'],
  accessory: [
    'Sem acessório',
    'Óculos',
    'Fones',
    'Laço',
    'Aparelho auditivo',
    'Sardas',
    'Óculos e aparelho',
    'Boné',
    'Faixa',
  ],
  shirt: ['Azul', 'Verde', 'Rosa', 'Laranja', 'Roxo', 'Marinho'],
  badge: ['Coração', 'Estrela', 'Raio', 'Sem estampa'],
  friend: ['Sem companhia', 'Gato', 'Coelho', 'Ursinho', 'Raposa'],
  fur: ['Dourado', 'Lilás', 'Azul-piscina', 'Coral'],
  sky: ['Céu', 'Sol', 'Menta', 'Pétala', 'Lavanda', 'Neve'],
}
export type Part = keyof typeof parts
export type Look = Record<Part, number>
export const labels: Record<Part, string> = {
  tone: 'Pele',
  hair: 'Cabelo',
  dye: 'Cor do cabelo',
  eyes: 'Olhos',
  mouth: 'Boca',
  accessory: 'Acessório',
  shirt: 'Roupa',
  badge: 'Estampa',
  sky: 'Fundo',
  friend: 'Companheiro',
  fur: 'Cor do amigo',
}
export const keys = Object.keys(parts) as Part[]
export const initial: Look = {
  tone: 2,
  hair: 1,
  dye: 0,
  eyes: 0,
  mouth: 1,
  accessory: 0,
  shirt: 0,
  badge: 1,
  sky: 1,
  friend: 0,
  fur: 0,
}

export function readLook(input: unknown): Look {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Avatar inválido')
  const look = { ...initial }
  const legacy = !('friend' in input) && !('fur' in input)
  for (const key of keys) {
    if (legacy && (key === 'friend' || key === 'fur')) continue
    const value = (input as Partial<Look>)[key]
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value >= parts[key].length)
      throw Error('Opção inválida')
    look[key] = value
  }
  return look
}

export function shuffle(random = Math.random): Look {
  const next = { ...initial }
  for (const key of keys) next[key] = Math.floor(random() * parts[key].length)
  return next
}

export function scope(base: string, user: string, child: string) {
  return JSON.stringify(['avatar.v1', base, user, child])
}
