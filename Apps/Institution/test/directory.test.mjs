import assert from 'node:assert/strict'
import test from 'node:test'
import { directoryView } from '../src/management/ManagementModel.ts'

test('filtra sem acentos, conserva totais e identifica homônimos mesmo após filtrar por função', () => {
  const rows = [
    { id: '1', name: 'André', role: 'manager' },
    { id: '2', name: 'André', role: 'pro' },
    { id: '3', name: 'Ana', role: 'owner' },
  ]
  const result = directoryView(rows, ' andRE ', 'pro')
  assert.deepEqual(result.matches, [rows[1]])
  assert.equal(result.names.get('André'), 2)
  assert.equal(result.totals.get('owner'), 1)
  assert.equal(result.totals.get('pro'), 1)
  assert.deepEqual(directoryView(rows, '', '').matches, rows)
})

test('filtros de grupos e turmas consideram somente a lista recebida para a organização', () => {
  const groups = [
    { id: 'a', name: 'Ipê', kind: 'group' },
    { id: 'b', name: 'Ipê Amarelo', kind: 'class' },
  ]
  assert.deepEqual(directoryView(groups, 'ipe', 'class').matches, [groups[1]])
  assert.deepEqual(directoryView(groups, '', 'pro').matches, [])
  assert.equal(directoryView([], 'ipe', 'group').totals.size, 0)
  assert.deepEqual(directoryView([], '', '').matches, [])
})
