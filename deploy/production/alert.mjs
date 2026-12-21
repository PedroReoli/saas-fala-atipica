import { pathToFileURL } from 'node:url'
import { randomUUID } from 'node:crypto'

const units = new Set([
  'fala-api.service',
  'fala-backup@run.service',
  'fala-backup@check.service',
  'fala-audit.service',
  'fala-health.service',
])
export async function notify(unit, config, send = fetch) {
  if (!units.has(unit)) throw Error('Unidade inválida.')
  const url = new URL(config.FALA_ALERT_URL)
  const token = config.FALA_ALERT_TOKEN
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^[A-Za-z0-9_.~-]{24,256}$/.test(token ?? '')
  )
    throw Error('Configuração inválida.')
  const payload = { id: randomUUID(), at: new Date().toISOString(), service: unit, event: 'failure' }
  const response = await send(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      'Idempotency-Key': payload.id,
    },
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify(payload),
  })
  await response.body?.cancel()
  if (!response.ok) throw Error('Falha na entrega.')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await notify(process.argv[2], process.env)
    console.log('Alerta aceito pelo destinatário.')
  } catch {
    console.error('ALERTA_NAO_ENTREGUE')
    process.exitCode = 1
  }
}
