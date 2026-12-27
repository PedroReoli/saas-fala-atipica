import { useState } from 'react'
import { series, summarizeMonths } from './followupModel'
import { Button, Notice } from '../../../shared/web'
import { message, type Client } from './client'

export function SkillMonths({ client, path }: { client: Client; path: string }) {
  const [rows, set] = useState<ReturnType<typeof series.parse>['items']>()
  const totals = rows && summarizeMonths(rows)
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  async function read() {
    lock(true)
    fail('')
    try {
      const raw = await client.request(path + '/months')
      set(series.parse(raw).items)
    } catch (e) {
      fail(message(e))
    } finally {
      lock(false)
    }
  }
  return <div className="stack">
    <Button busy={busy} variant="secondary" aria-expanded={!!rows} onClick={() => rows ? set(undefined) : void read()}>
      {rows ? 'Ocultar série mensal' : 'Comparar por mês'}
    </Button>
    {error && <Notice state="error">{error}</Notice>}
    {rows && <>
      <small>Últimos 12 meses com registros em UTC, mesma versão e prazo. Meses sem observações são omitidos.</small>
      {totals && <aside className="practice-card stack">
        <strong>{totals.occurrences} de {totals.opportunities} oportunidades · {totals.percent}%</strong>
        <span>{totals.samples} registros em {rows.length} {rows.length === 1 ? 'mês' : 'meses'} com observações.</span>
        <small>O total considera cada oportunidade. Compare o contexto e o apoio oferecido antes de interpretar diferenças. O mês mais recente pode estar incompleto.</small>
      </aside>}
      {!rows.length && <Notice state="empty" />}
      {rows.map(({ month, occurrences, opportunities, samples }) => {
        const [year, mm] = month.split('-')
        const percentage = Math.round(100 * occurrences / opportunities)
        return <div className="practice-month" key={month}>
          <strong>{mm}/{year}</strong>
          <meter aria-label={'Ocorrências em ' + month} value={occurrences} max={opportunities} />
          <span>{occurrences}/{opportunities} · {percentage}% · {samples} reg.</span>
        </div>
      })}
    </>}
  </div>
}
