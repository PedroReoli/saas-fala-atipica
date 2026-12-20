type Storage = {
  getAllKeys(): Promise<readonly string[]>
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}

const prefix = 'sealed.1.'
export function protectQueue<Key>(
  storage: Storage,
  loadKey: () => Promise<Key>,
  cipher: {
    seal(key: Key, scope: string, value: string): Promise<string>
    open(key: Key, scope: string, value: string): Promise<string>
  },
): Storage {
  // Mesmo no primeiro uso, escritas concorrentes devem usar a mesma chave.
  let pending: Promise<Key> | undefined
  function key() {
    pending ??= loadKey().finally(() => { pending = undefined })
    return pending
  }
  return {
    getAllKeys: () => storage.getAllKeys(),
    removeItem: scope => storage.removeItem(scope),
    async getItem(scope) {
      const value = await storage.getItem(scope)
      // Versões antigas usavam JSON. A sincronização valida e remove o registro
      // original após o recibo, sem regravar uma rodada removida em paralelo.
      if (value === null || value.startsWith('{')) return value
      if (!value.startsWith(prefix)) throw Error('Formato da fila desconhecido.')
      return cipher.open(await key(), scope, value.slice(prefix.length))
    },
    async setItem(scope, value) {
      const sealed = await cipher.seal(await key(), scope, value)
      await storage.setItem(scope, prefix + sealed)
    },
  }
}
