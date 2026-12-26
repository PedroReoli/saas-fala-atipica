export const frames = [
  { name: 'Lagoa', price: 1, color: '#008679', dash: '22 5' },
  { name: 'Cereja', price: 2, color: '#bf3059', dash: '2 10' },
  { name: 'Galáxia', price: 3, color: '#6347b4', dash: '30 8 3 8' },
  { name: 'Raio de sol', price: 4, color: '#d48408', dash: '6 6' },
] as const
export type Album = { stamps: string[]; owned: number[]; wearing: number | null }
export const blank: Album = { stamps: [], owned: [], wearing: null }
export const balance = (a: Album) => a.stamps.length - a.owned.reduce((sum, id) => sum + frames[id].price, 0)

export function readAlbum(raw: unknown, valid: string[]): Album {
  if (!raw || typeof raw !== 'object') throw Error('Álbum indisponível')
  const { stamps, owned, wearing } = raw as Album
  if (!Array.isArray(stamps) || !Array.isArray(owned) ||
      stamps.length > valid.length || owned.length > frames.length ||
      !stamps.every(s => valid.includes(s)) || !owned.every(n => Number.isInteger(n) && n >= 0 && n < frames.length) ||
      (wearing !== null && !owned.includes(wearing)) ||
      new Set(stamps).size !== stamps.length || new Set(owned).size !== owned.length ||
      balance({ stamps, owned, wearing }) < 0) throw Error('Álbum inválido')
  return { stamps, owned, wearing }
}

export function earn(a: Album, stamp: string): Album {
  return a.stamps.includes(stamp) ? a : { ...a, stamps: [...a.stamps, stamp] }
}

export function wear(a: Album, id: number | null): Album {
  if (id === null || a.owned.includes(id)) return { ...a, wearing: id }
  if (!Number.isInteger(id) || !frames[id] || balance(a) < frames[id].price) return a
  return { ...a, owned: [...a.owned, id], wearing: id }
}
