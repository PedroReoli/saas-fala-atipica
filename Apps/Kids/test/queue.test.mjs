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
