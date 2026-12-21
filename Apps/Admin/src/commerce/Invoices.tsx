import { useEffect, useState } from 'react'
import { z } from 'zod'
import { money, type ProLicense, type Request } from '../model'

const invoice = z.object({
  id: z.uuid(), due: z.iso.date(), cents: z.int().positive(),
  state: z.enum(['open','paid','void','overdue']), closedAt: z.iso.datetime().nullable(),
})
const list = z.object({ items: z.array(invoice) })
const states = { open: 'Em aberto', paid: 'Paga', void: 'Cancelada', overdue: 'Em atraso' }
const date = (day: string) => day.slice(0,10).split('-').reverse().join('/')
const limit = 12

export function Invoices({ request, row }: { request: Request; row: ProLicense }) {
  const path = 'pro-licenses/' + encodeURIComponent(row.proId) + '/invoices'
  const [page, setPage] = useState(0)
  const [revision, refresh] = useState(0)
  const [items, setItems] = useState<z.infer<typeof invoice>[]>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    request(path + '?limit=' + limit + '&offset=' + page * limit, list)
      .then(data => { if (active) setItems(data.items) })
      .catch(cause => { if (active) setError(cause.message) })
    return () => { active = false }
  }, [page, path, request, revision])

  function load(index: number) {
    setItems(undefined)
    setPage(index)
    setError('')
    refresh(n => n+1)
  }
  async function save(change: { action: 'paid' | 'void'; id: string } | { due: string }) {
    if (busy) return
    const issuing = 'due' in change
    if (!issuing && !confirm(change.action === 'paid' ? 'Conferiu o recebimento integral? A baixa é definitiva.' : 'Cancelar definitivamente esta fatura?')) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      if (issuing) {
        const saved = await request(path, invoice, { ...change, version: row.version })
        if (saved.due !== change.due || saved.cents !== row.monthlyCents) throw Error('Atualize para conferir a fatura.')
      } else {
        const saved = await request(path + '/' + change.id, invoice, { action: change.action }, 'PATCH')
        if (saved.id !== change.id || saved.state !== change.action) throw Error('Confira a situação da fatura.')
      }
      setNotice(issuing ? 'Fatura emitida.' : 'Fatura atualizada.')
      load(issuing ? 0 : page)
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return <section className="card">
    <h2>Faturas de {row.name}</h2>
    <p>Uma fatura por mês de vencimento em UTC. A baixa é manual. O atraso não suspende o acesso.</p>
    {row.status === 'active' && row.monthlyCents ? (
      <form onSubmit={event => {
        event.preventDefault()
        void save({ due: String(new FormData(event.currentTarget).get('due')) })
      }}>
        <label>Vencimento<input type="date" name="due" min={row.checkedAt?.slice(0,10)} max={row.expiresAt?.slice(0,10)} required /></label>
        <button disabled={busy || !items}>Emitir fatura de {money(row.monthlyCents)}</button>
      </form>
    ) : <p>Emissão disponível em assinaturas ativas com mensalidade positiva.</p>}
    {error && <p role="alert">{error} <button onClick={() => load(page)}>Atualizar faturas</button></p>}
    {notice && <p role="status">{notice}</p>}
    {!items && !error && <p role="status">Consultando…</p>}
    {items && <>
      {!items.length && <p>Sem faturas nesta página.</p>}
      <ul>{items.map(item => <li key={item.id}>
        <div>{money(item.cents)}<small>Vencimento {date(item.due)}</small></div>
        <span>{states[item.state]} {item.closedAt && date(item.closedAt)}</span>
        <div className="buttons">
          {!item.closedAt && <>
            <button disabled={busy} onClick={() => save({ id:item.id, action:'paid' })}>Confirmar recebimento</button>
            <button className="light" disabled={busy} onClick={() => save({ id:item.id, action:'void' })}>Cancelar fatura</button>
          </>}
        </div>
      </li>)}</ul>
      <div className="actions">
        <button disabled={busy || !page} onClick={() => load(page-1)}>Anterior</button>
        <button disabled={busy || items.length < limit} onClick={() => load(page+1)}>Próxima</button>
      </div>
    </>}
  </section>
}
