type Check = 'database' | 'audit'
type Inspection = { kind: Check; state: 'queued' | 'running' | 'passed' | 'failed' }
type Signals = {
  backupAt: string | null
  freeBytes: number | null
  open: number
  failures: readonly { at: string }[]
  jobs: readonly Inspection[]
}

const hour = 60 * 60 * 1000
const backupLimit = 26 * hour
const recentWindow = 15 * 60 * 1000
const pending = (job: Inspection) => job.state === 'queued' || job.state === 'running'

export function diagnostics(signals: Signals, now: number) {
  const attention: string[] = []
  const review: string[] = []
  const backupTime = Date.parse(signals.backupAt ?? '')
  if (!signals.backupAt) {
    review.push('Backup sem sinal. Confira se o agendador está habilitado e se a verificação terminou.')
  } else if (!Number.isFinite(backupTime) || backupTime > now) {
    review.push('Data do backup inconsistente. Confira o relógio do aparelho e do servidor.')
  } else if (now - backupTime > backupLimit) {
    attention.push('Verificação atrasada. O último sinal de backup tem mais de 26 horas. Confira o agendador e preserve a cópia anterior.')
  }

  if (signals.freeBytes === 0) attention.push('Sem espaço livre no volume do banco. Verifique o armazenamento antes de novas gravações.')
  if (signals.freeBytes === null) review.push('Espaço livre indisponível. Confira o volume no host ou se o banco está em memória.')
  if (signals.open) attention.push('Há incidentes abertos. Confira a gravidade e os responsáveis pela resposta.')

  const recent = signals.failures.filter(({ at }) => {
    const age = now - Date.parse(at)
    return age >= 0 && age <= recentWindow
  }).length
  if (recent) attention.push('Falhas nos últimos 15 minutos entre as exibidas (' + recent + '). Confira os identificadores em Incidentes.')

  // A API devolve os dez trabalhos mais recentes, em ordem inversa de criação.
  for (const kind of ['database', 'audit'] as const) {
    const subject = kind === 'database' ? 'Banco' : 'Auditoria'
    const jobs = signals.jobs.filter(job => job.kind === kind)
    const last = jobs.find(job => !pending(job))
    if (last?.state === 'failed') attention.push(subject + ' com falha na última inspeção concluída. Preserve os registros e investigue antes de repetir.')
    if (jobs.some(pending)) review.push(subject + ' em verificação. Atualize a central para consultar o resultado.')
    else if (!last) review.push(subject + ' sem inspeção na lista atual. Consulte a fila de verificações.')
  }
  return { attention, review }
}
