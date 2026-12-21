import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveEndpoints } from '../src/config/endpoints.ts'

test('usa o endereço local apenas em desenvolvimento', () => {
  assert.equal(resolveEndpoints(undefined, true).API_BASE_URL, 'http://127.0.0.1:3001/api')
  assert.throws(() => resolveEndpoints(' ', false), /VITE_API_BASE_URL/)
})

test('normaliza barras finais e usa a origem configurada no Socket.IO', () => {
  assert.deepEqual(resolveEndpoints('https://pro.example.org:9443/api/', false), {
    API_BASE_URL: 'https://pro.example.org:9443/api',
    SOCKET_URL: 'https://pro.example.org:9443',
  })
})

test('rejeita protocolo, caminho ou componentes inadequados', () => {
  for (const value of ['ftp://example.org/api', '/api', 'https://example.org',
    'https://user@example.org/api', 'https://example.org/api?a=1', 'https://example.org/api#test']) {
    assert.throws(() => resolveEndpoints(value, true), /VITE_API_BASE_URL/)
  }
})
