const database = 'fala.kids.queue.v1'
const store = 'keys'
const encoder = new TextEncoder()
const nonceSize = 12

export function generateQueueKey() {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export function hasSealedRows(storage: Pick<Storage, 'key' | 'length' | 'getItem'>) {
  for (let n = 0; n < storage.length; n++) {
    const key = storage.key(n)
    if (key?.startsWith('fa:kids:') && storage.getItem(key)?.startsWith('sealed.')) return true
  }
  return false
}

function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    let cancelled = false
    const fail = () => {
      cancelled = true
      reject(Error('Não foi possível abrir o cofre da fila.'))
    }
    request.onblocked = fail
    request.onerror = fail
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onsuccess = () => {
      if (cancelled) request.result.close()
      else resolve(request.result)
    }
  })
}

// A geração da chave é assíncrona. Na segunda consulta o IndexedDB serializa
// as abas e a primeira chave confirmada vence sem sobrescrever uma anterior.
function lookup(db: IDBDatabase, candidate?: CryptoKey): Promise<CryptoKey | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, candidate ? 'readwrite' : 'readonly')
    const bucket = tx.objectStore(store)
    const request = bucket.get('aes-gcm')
    let key: CryptoKey | undefined
    tx.onabort = () => reject(Error('Chave da fila indisponível.'))
    tx.oncomplete = () => resolve(key)
    request.onsuccess = () => {
      const saved: unknown = request.result
      if (saved !== undefined) {
        if (
          !(saved instanceof CryptoKey) ||
          saved.type !== 'secret' ||
          saved.extractable ||
          saved.algorithm.name !== 'AES-GCM' ||
          (saved.algorithm as AesKeyAlgorithm).length !== 256 ||
          !saved.usages.includes('encrypt') ||
          !saved.usages.includes('decrypt')
        )
          return tx.abort()
        key = saved
      } else if (candidate) {
        try {
          if (hasSealedRows(localStorage)) return tx.abort()
          bucket.add(candidate, 'aes-gcm')
          key = candidate
        } catch {
          tx.abort()
        }
      }
    }
  })
}

export async function webQueueKey() {
  const db = await connect()
  try {
    const key = (await lookup(db)) ?? (await lookup(db, await generateQueueKey()))
    if (!key) throw Error('Chave da fila indisponível.')
    return key
  } finally {
    db.close()
  }
}

export const webCipher = {
  async seal(key: CryptoKey, scope: string, value: string) {
    const iv = crypto.getRandomValues(new Uint8Array(nonceSize))
    const body = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: encoder.encode(scope) },
      key,
      encoder.encode(value),
    )
    const bytes = new Uint8Array(nonceSize + body.byteLength)
    bytes.set(iv)
    bytes.set(new Uint8Array(body), nonceSize)
    return btoa(String.fromCharCode(...bytes))
  },
  async open(key: CryptoKey, scope: string, value: string) {
    const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
    const body = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, nonceSize), additionalData: encoder.encode(scope) },
      key,
      bytes.slice(nonceSize),
    )
    return new TextDecoder('utf-8', { fatal: true }).decode(body)
  },
}
