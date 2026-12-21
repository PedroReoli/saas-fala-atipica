import test from 'node:test'
import assert from 'node:assert/strict'
import { protectQueue } from '../src/sync/protectQueue.ts'

function fixture() {
  const items = new Map()
  const storage = {
    getItem: async key => items.get(key) ?? null,
    setItem: async (key, value) => items.set(key, value),
    getAllKeys: async () => [...items.keys()],
    removeItem: async key => items.delete(key),
  }
  // Cofre simulado para testar o contrato da fila sem depender das APIs nativas.
  const vault = new Map()
  const cipher = {
    async seal(key, scope, value) {
      const ref = crypto.randomUUID()
      vault.set(ref, { key, scope, value })
      return ref
    },
    async open(key, scope, ref) {
      const saved = vault.get(ref)
      if (!saved || saved.scope !== scope || saved.key !== key) throw Error('Chave ou escopo inválido')
      return saved.value
    },
  }
  return { storage, items, create: loadKey => protectQueue(storage, loadKey, cipher) }
}

test('fila nativa compartilha a primeira inicialização e rejeita troca de escopo', async () => {
  const { items, create } = fixture()
  let calls = 0
  const queue = create(async () => { calls++; return 'local' })
  await Promise.all([queue.setItem('a', 'partida 1'), queue.setItem('b', 'partida 2')])
  assert.equal(calls, 1)
  assert.ok(!items.get('a').includes('partida'))
  assert.equal(await queue.getItem('a'), 'partida 1')
  items.set('b', items.get('a'))
  await assert.rejects(queue.getItem('b'), /escopo/)
  await assert.rejects(create(async () => 'outro').getItem('a'), /Chave/)
  assert.equal(items.size, 2)
})

test('preserva a fila antiga e não grava em claro se o cofre falhar', async () => {
  const { items, create } = fixture()
  items.set('old', '{"requestId":"legacy"}')
  items.set('future', 'sealed.2.dados')
  const queue = create(async () => { throw Error('Cofre indisponível') })
  assert.equal(await queue.getItem('old'), items.get('old'))
  await assert.rejects(queue.getItem('future'), /desconhecido/)
  await assert.rejects(queue.setItem('new', 'partida'), /Cofre/)
  assert.equal(items.size, 2)
  await queue.removeItem('old')
  assert.equal(await queue.getItem('old'), null)
})

import { generateQueueKey, hasSealedRows, webCipher } from '../src/sync/webQueue.ts'

test('web usa chave não exportável, nonce novo e autenticação do escopo', async () => {
  const key = await generateQueueKey()
  assert.equal(key.extractable, false)
  assert.equal(key.algorithm.length, 256)
  await assert.rejects(crypto.subtle.exportKey('raw', key))
  const a = await webCipher.seal(key, 'perfil-1', 'rodada sintética')
  const b = await webCipher.seal(key, 'perfil-1', 'rodada sintética')
  assert.notEqual(a, b)
  assert.equal(await webCipher.open(key, 'perfil-1', a), 'rodada sintética')
  await assert.rejects(webCipher.open(key, 'perfil-2', a))
  await assert.rejects(webCipher.open(await generateQueueKey(), 'perfil-1', b))
  const bytes = Buffer.from(a, 'base64')
  bytes[15] ^= 1
  await assert.rejects(webCipher.open(key, 'perfil-1', bytes.toString('base64')))
})

test('a proteção cobre todas as contas da origem e versões futuras da fila', () => {
  const entries = { 'outra:chave': 'sealed.1.outro', 'fa:kids:legado': '{"requestId":"id"}' }
  const storage = {
    get length() { return Object.keys(entries).length },
    key: i => Object.keys(entries)[i],
    getItem: k => entries[k],
  }
  assert.equal(hasSealedRows(storage), false)
  entries['fa:kids:perfil-2'] = 'sealed.2.cifrado'
  assert.equal(hasSealedRows(storage), true)
})

test('não grava em claro nem substitui o conteúdo na ausência da chave web', async () => {
  const { items, storage } = fixture()
  const key = await generateQueueKey()
  const queue = protectQueue(storage, async () => key, webCipher)
  await queue.setItem('fa:kids:1', '{"game":"palavras"}')
  const sealed = items.get('fa:kids:1')
  assert.match(sealed, /^sealed\.1\./)
  assert.equal(sealed.includes('palavras'), false)
  const missing = protectQueue(storage, async () => { throw Error('sem chave') }, webCipher)
  await assert.rejects(missing.getItem('fa:kids:1'))
  await assert.rejects(missing.setItem('fa:kids:2', '{}'))
  assert.equal(items.size, 1)
  assert.equal(items.get('fa:kids:1'), sealed)
})
