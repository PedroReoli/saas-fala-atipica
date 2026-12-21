import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { notify } from './alert.mjs'
test('alerta envia somente metadados autorizados e rejeita redirecionamento', async () => {
  const config = {
    FALA_ALERT_TOKEN: randomUUID(),
    FALA_ALERT_URL: 'https://plantao.example.invalid/events',
    FALA_DB_PATH: 'privado',
  }
  const mock = async (url, options) => {
    assert.equal(url.href, config.FALA_ALERT_URL)
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.Authorization, 'Bearer ' + config.FALA_ALERT_TOKEN)
    const event = JSON.parse(options.body)
    assert.deepEqual(Object.keys(event), ['id', 'at', 'service', 'event'])
    assert.equal(event.id, options.headers['Idempotency-Key'])
    assert.equal(event.service, 'fala-audit.service')
    assert.equal(event.event, 'failure')
    return new Response(null, { status: 202 })
  }
  await notify('fala-audit.service', config, mock)
  await assert.rejects(
    notify('fala-api.service', config, async () => new Response(null, { status: 503 })),
    /entrega/,
  )
  await assert.rejects(notify('outra', config, mock), /Unidade/)
  for (const url of [
    'http://plantao.invalid',
    'https://token@plantao.invalid',
    'https://plantao.invalid/?token=x',
  ])
    await assert.rejects(notify('fala-api.service', { ...config, FALA_ALERT_URL: url }, mock), /Configuração/)
})
