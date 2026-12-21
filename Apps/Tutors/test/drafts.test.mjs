import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { createDrafts } from '../src/family/drafts.ts'

test('uma nova consulta mantém o rascunho e a chave de envio incerto só para o destinatário original', () => {
  const drafts = createDrafts()
  drafts.edit('pro1', ' Meu texto ')
  const sent = drafts.prepare('pro1', 'Meu texto', randomUUID)
  drafts.retain([{ id: 'pro1' }, { id: 'pro2' }])
  assert.equal(drafts.read('pro1'), ' Meu texto ')
  assert.equal(drafts.prepare('pro1', drafts.read('pro1').trim(), randomUUID), sent)
  assert.equal(drafts.read('pro2'), '')
  assert.notEqual(drafts.prepare('pro2', 'Meu texto', randomUUID), sent)
  assert.equal(createDrafts().read('pro1'), '')
  drafts.edit('pro1', 'Outro texto')
  assert.notEqual(drafts.prepare('pro1', 'Outro texto', randomUUID), sent)
})

test('confirmação ou revogação remove o rascunho e a chave, mesmo se o vínculo voltar', () => {
  for (const clear of [store => store.confirmed('pro1'), store => store.retain([])]) {
    const drafts = createDrafts()
    drafts.edit('pro1', 'Teste')
    const id = drafts.prepare('pro1', 'Teste', randomUUID)
    clear(drafts)
    drafts.retain([{ id: 'pro1' }])
    assert.equal(drafts.read('pro1'), '')
    assert.notEqual(drafts.prepare('pro1', 'Teste', randomUUID), id)
  }
})
