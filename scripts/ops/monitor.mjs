#!/usr/bin/env node
import { get } from 'node:http'
import { pathToFileURL } from 'node:url'

const iso = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value
const validPort = port => Number.isInteger(port) && port > 0 && port <= 65535
const route = /^(?:unknown|\/api\/(?:health|docs\.json|v1(?:\/(?:[a-z-]+|:[a-zA-Z]+))+))$/

function valid(entry) {
  if (!entry || typeof entry !== 'object' || Object.keys(entry).length !== 9) return false
  const { at, requestId, app, method, endpoint, status, responseTime, success, error } = entry
  return iso(at) && typeof requestId === 'string' &&
    /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(requestId) &&
    ['kids', 'tutors', 'pro', 'institution', 'admin', 'unknown'].includes(app) &&
    ['GET', 'HEAD', 'OPTIONS', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(method) &&
    typeof endpoint === 'string' && route.test(endpoint) &&
    Number.isInteger(status) && status >= 200 && status < 600 &&
    typeof responseTime === 'string' && /^\d{1,10}ms$/.test(responseTime) &&
    success === (status < 400) && error === (success ? null : 'HTTP ' + status)
}

export function windowStats() {
  const ms = []
  const counts = { requests: 0, invalid: 0, http4xx: 0, http5xx: 0, writes: 0, writeFailures: 0,
    sync: 0, syncFailures: 0 }
  return {
    add(line) {
      if (!line || /^API local em http:\/\/127\.0\.0\.1:\d+\/api\/health$/.test(line)) return
      let record
      try {
        if (line.length <= 2048 && ms.length < 10000) record = JSON.parse(line)
      } catch {
        // Não imprimir conteúdo nem mensagens do parser.
      }
      if (!valid(record)) {
        counts.invalid++
        return
      }
      counts.requests++
      ms.push(Number.parseInt(record.responseTime, 10))
      if (record.status >= 500) counts.http5xx++
      else if (record.status >= 400) counts.http4xx++
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(record.method) &&
          !['/api/v1/login', '/api/v1/logout', '/api/v1/admin/login', '/api/v1/admin/logout', '/api/v1/admin/google', '/api/v1/organization-invitations/preview', 'unknown'].includes(record.endpoint)) {
        counts.writes++
        if (!record.success) counts.writeFailures++
        if (record.method === 'POST' && record.endpoint === '/api/v1/children/:childId/attempts') {
          counts.sync++
          if (!record.success) counts.syncFailures++
        }
      }
    },
    summary() {
      ms.sort((a, b) => a - b)
      return { ...counts, p95Ms: ms[Math.ceil(ms.length * 0.95) - 1] ?? null }
    },
  }
}

export async function health(port) {
  if (!validPort(port)) throw new Error('Porta local inválida.')
  const start = performance.now()
  const online = await new Promise(resolve => {
    // Sem proxy de ambiente, resolução de nomes ou redirecionamentos.
    const request = get({ host: '127.0.0.1', port, path: '/api/health', agent: false,
      headers: process.env.FALA_LOCAL_PROXY_CHECK === '1' ? { 'X-Forwarded-Proto': 'https', 'X-Forwarded-For': '127.0.0.1' } : {},
      signal: AbortSignal.timeout(3000) }, response => {
      response.on('error', () => resolve(false))
      if (response.statusCode !== 200 || !/^application\/json(?:;|$)/i.test(response.headers['content-type'] ?? '')) {
        response.destroy()
        return resolve(false)
      }
      let body = ''
      response.setEncoding('utf8')
      response.on('data', chunk => {
        body += chunk
        if (body.length > 2048) {
          response.destroy()
          resolve(false)
        }
      })
      response.on('end', () => {
        try {
          const result = JSON.parse(body)
          resolve(result.status === 'online' && iso(result.timestamp) && Number.isFinite(result.uptime) && result.uptime >= 0)
        } catch {
          resolve(false)
        }
      })
    })
    request.on('error', () => resolve(false))
  })
  return { online, latencyMs: Math.ceil(performance.now() - start) }
}

export function alerts(probe, stats) {
  const reasons = []
  if (!probe.online) reasons.push('HEALTH')
  else if (probe.latencyMs > 1000) reasons.push('HEALTH_LENTO')
  if (stats) {
    if (stats.invalid) reasons.push('LOG_INVALIDO')
    if (!stats.requests) reasons.push('SEM_AMOSTRA')
    if (stats.http5xx) reasons.push('HTTP_5XX')
    if (stats.p95Ms > 1000) reasons.push('P95_ALTO')
    if (stats.writeFailures) reasons.push('GRAVACAO')
    if (stats.syncFailures) reasons.push('SINCRONIZACAO')
  }
  return reasons
}

async function report(port, stats) {
  const probe = await health(port)
  const reasons = alerts(probe, stats)
  console.log(JSON.stringify({ at: new Date().toISOString(), ...probe, stats }))
  if (reasons.length) {
    console.error('ALERTA LOCAL · ' + reasons.join(', '))
    process.exitCode = 1
  }
}

async function main([raw, mode, ...rest]) {
  const port = Number(raw)
  if (!/^\d{1,5}$/.test(raw) || !validPort(port) || (mode !== undefined && mode !== '--logs') || rest.length) {
    console.error('Uso: node scripts/ops/monitor.mjs PORTA [--logs]')
    process.exitCode = 2
    return
  }
  if (!mode) return report(port, null)
  let stats = windowStats()
  let line = ''
  let pending = Promise.resolve()
  const timer = setInterval(() => {
    pending = report(port, stats.summary())
    stats = windowStats()
  }, 30000)
  try {
    process.stdin.setEncoding('utf8')
    for await (const chunk of process.stdin) {
      const parts = chunk.split('\n')
      for (const [index, piece] of parts.entries()) {
        line = (line + piece).slice(0, 2049)
        if (index < parts.length - 1) {
          stats.add(line.replace(/\r$/, ''))
          line = ''
        }
      }
    }
  } finally {
    clearInterval(timer)
  }
  if (line) stats.add(line)
  await pending
  await report(port, stats.summary())
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(() => {
    console.error('ALERTA LOCAL · MONITOR_INDISPONIVEL')
    process.exitCode = 2
  })
}
