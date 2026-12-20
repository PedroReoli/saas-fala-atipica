import test from 'node:test'
import assert from 'node:assert/strict'
import { price, sessionSchema, client, pages } from '../src/model.ts'
import { resolveEndpoints } from '../src/config/endpoints.ts'
test('converte reais em centavos sem aceitar sinais, expoentes ou frações extras', () => {
  for (const [input, cents] of [
    ['19,99', 1999],
    ['0.1', 10],
    ['12', 1200],
  ])
    assert.equal(price(input), cents)
  for (const input of ['-1', '+2', '1e6', '1,234', '']) assert.throws(() => price(input))
})
test('somente sessão administrativa válida e transporte seguro fora do loopback', () => {
  const s = {
    user: { id: 'a', name: 'A', email: 'admin@example.invalid', role: 'admin' },
    token: 'synthetic',
    expiresAt: new Date(Date.now() + 30000).toISOString(),
  }
  assert.ok(sessionSchema.safeParse(s).success)
  assert.ok(!sessionSchema.safeParse({ ...s, user: { ...s.user, role: 'manager' } }).success)
  assert.ok(!sessionSchema.safeParse({ ...s, expiresAt: new Date(0).toISOString() }).success)
  for (const url of [
    'http://example.invalid/api',
    'https://x:y@example.invalid/api',
    'https://example.invalid/api?q=1',
  ])
    assert.throws(() => resolveEndpoints(url, false))
})
test('nega retorno indevido, 401 encerra sessão e conteúdo do erro não vai para a UI', async (t) => {
  let denied = 0
  const request = client('https://example.invalid/api', () => denied++, 'synthetic')
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: { message: 'privado' } }, { status: 401 }),
  )
  await assert.rejects(request('accounts', pages.accounts), /Acesso recusado/)
  assert.equal(denied, 1)
  mock.mock.mockImplementation(async () =>
    Response.json({ data: { items: [{ role: 'admin' }], total: 1, limit: 20, offset: 0 } }),
  )
  await assert.rejects(request('accounts', pages.accounts), /Resposta inesperada/)
})

test('painel valida o método de habilitação, a mensalidade e o saldo em atraso', () => {
  const item = {
    proId: 'pro-1', name: 'Teste', email: 'teste@example.invalid', version: 2,
    status: 'active', expiresAt: '2099-01-01T00:00:00.000Z', checkedAt: '2026-01-01T00:00:00.000Z',
    verification: 'registry', monthlyCents: 15000, overdueCents: 0,
  }
  const parse = changes => pages['pro-licenses'].parse({
    items: [{ ...item, ...changes }], total: 1, limit: 20, offset: 0,
  })
  assert.equal(parse({}).items[0].monthlyCents, 15000)
  for (const invalid of [{ verification: 'auto' }, { monthlyCents: 0.9 }, { overdueCents: -1 }])
    assert.throws(() => parse(invalid))
})
