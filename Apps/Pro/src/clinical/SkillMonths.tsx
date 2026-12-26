import { useState } from 'react'
import { z } from 'zod'
import { Button, Notice } from '../../../shared/web'
import { message, type Client } from './client'

const monthly = z.strictObject({
  month: z.string().regex(/^\d{4}-\d{2}$/), samples: z.int().positive(),
  opportunities: z.int().positive(), occurrences: z.int().nonnegative(),
})
export function SkillMonths({ client, path }: { client: Client; path: string }) {
  const [rows, set] = useState<z.infer<typeof monthly>[]>()
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  async function read() {
    lock(true)
    fail('')
    try {
      const raw = await client.request(path + '/months')
      set(z.strictObject({ items: monthly.array().max(12) }).parse(raw).items)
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
