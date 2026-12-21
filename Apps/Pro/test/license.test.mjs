import assert from 'node:assert/strict'
import test from 'node:test'
import { readLicense } from '../src/license/model.ts'

test('confere o titular e exige validade para a licença ativa', () => {
  const pending = { proId: 'p', status: 'pending', expiresAt: null, version: 1 }
  assert.equal(readLicense(pending, 'p').status, 'pending')
  assert.throws(() => readLicense(pending, 'outro'))
  assert.throws(() => readLicense({ ...pending, status: 'active' }, 'p'))
  assert.throws(() => readLicense({ ...pending, status: 'paid' }, 'p'))
  const active = { ...pending, status: 'active', version: 2, expiresAt: '2099-01-01T00:00:00.000Z' }
  assert.deepEqual(readLicense(active, 'p'), active)
})
