// Janela limitada. Falhas incluem somente correlação gerada pelo servidor e padrão fixo da rota.
function metrics(capacity = 1000) {
  const window = []
  const errors = []
  let cursor = 0
  return {
    failures: () => errors.slice(),
    record(status, elapsed, requestId, operation) {
      if (status >= 500 && requestId) {
        errors.unshift({ at: new Date().toISOString(), status, requestId, operation })
        if (errors.length > 20) errors.pop()
      }
      window[cursor] = { status, elapsed }
      cursor = (cursor + 1) % capacity
    },
    snapshot() {
      const times = window.map((item) => item.elapsed).sort((a, b) => a - b)
      const count = times.length
      return {
        count,
        serverErrors: window.filter((item) => item.status >= 500).length,
        limited: window.filter((item) => item.status === 429).length,
        p95Ms: count ? times[Math.ceil(count * 0.95) - 1] : null,
      }
    },
  }
}
module.exports = { metrics }
