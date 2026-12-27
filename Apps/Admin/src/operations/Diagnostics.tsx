import { diagnostics } from './signalRules'

export function Diagnostics({ signals, receivedAt }: {
  signals: Parameters<typeof diagnostics>[0]
  receivedAt: number
}) {
  const { attention, review } = diagnostics(signals, receivedAt)
  return <section className="card triage" aria-label="Diagnóstico operacional">
    <h3>Diagnóstico operacional</h3>
    <p>Leitura local de {new Date(receivedAt).toLocaleString('pt-BR')}. Use “Atualizar central” para obter uma nova leitura.</p>
    {attention.length > 0 && <div className="triage-alert">
      <b>Prioridade de resposta · {attention.length}</b>
      {attention.map(item => <p key={item}>{item}</p>)}
    </div>}
    {review.length > 0 && <div className="triage-review">
      <b>A confirmar · {review.length}</b>
      {review.map(item => <p key={item}>{item}</p>)}
    </div>}
    {!attention.length && !review.length && <p className="policy-line">Sem alertas nos sinais consultados.</p>}
    <small>As inspeções e as falhas ficam no processo atual. Um sinal de backup recente não substitui o ensaio de restauração independente.</small>
  </section>
}
