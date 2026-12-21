import { useEffect, useState } from 'react'
import { z } from 'zod'
import { labels, pageSize, states, subjects, topics } from '../../../shared/web/support'
import type { Request } from '../model'

const ticket = z.strictObject({
  id:z.uuid(), category:z.enum(subjects), status:z.enum(states), version:z.int().min(1).max(3),
  createdAt:z.iso.datetime(), updatedAt:z.iso.datetime(), email:z.email(),
})
const list = z.strictObject({ items:ticket.array().max(pageSize), total:z.int().nonnegative() })
type Ticket = z.infer<typeof ticket>

export function Support({ request }: { request: Request }) {
  const [status, select] = useState<Ticket['status']>('received')
  const [offset, move] = useState(0)
  const [revision, reload] = useState(0)
  const [data, setData] = useState<z.infer<typeof list>>()
  const [error, report] = useState('')
  const [notice, announce] = useState('')
  const [busy, lock] = useState(false)

  function refresh(next: number) {
    setData(undefined)
    move(next)
    report('')
    reload(n => n+1)
  }
  useEffect(() => {
    let current = true
    request('support?status=' + status + '&offset=' + offset, list)
      .then(result => { if (current) setData(result) })
      .catch(e => { if (current) report(e.message) })
    return () => { current = false }
  }, [request, status, offset, revision])

  async function change(row: Ticket, action: 'review' | 'resolved' | 'closed') {
    if (busy || !confirm(topics[row.category] + ' · ' + row.email + '\nAlterar para “' + labels[action] + '”?'
      + (action === 'review' ? '' : ' Essa decisão é definitiva.'))) return
    lock(true)
    report('')
    announce('')
    try {
      const saved = await request('support/' + row.id, ticket, {version:row.version,action}, 'PATCH')
      if (saved.id !== row.id || saved.status !== action || saved.version !== row.version+1)
        throw Error('Atualização não confirmada. Confira a fila.')
      announce('Protocolo ' + saved.id + ' · ' + labels[action])
      refresh(data?.items.length === 1 && offset ? offset-pageSize : offset)
    } catch (e) {
      report(e instanceof Error ? e.message : 'Não foi possível confirmar. Atualize a fila.')
    } finally { lock(false) }
  }

  return <section className="card">
    <h2>Atendimento profissional</h2>
    <p>Comece pelos mais antigos. A situação fica visível para o profissional. Alterar o protocolo não muda licenças nem faturas.</p>
    <div className="actions">
      <label>Situação do protocolo
        <select disabled={busy} value={status} onChange={e => {
          select(z.enum(states).parse(e.target.value))
          announce('')
          refresh(0)
        }}>
          {states.map(key => <option value={key} key={key}>{labels[key]}</option>)}
        </select>
      </label>
      <button disabled={busy} onClick={() => refresh(offset)}>Atualizar fila</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">Carregando protocolos…</p>}
    {data && <>
      <p>{data.total} nesta situação</p>
      {data.items.map(row => <article key={row.id}>
        <h3>{topics[row.category]} · {row.email}</h3>
        <p>Abertura em {new Date(row.createdAt).toLocaleString('pt-BR')} · Atualizado em {new Date(row.updatedAt).toLocaleString('pt-BR')}</p>
        <p>Protocolo {row.id}</p>
        <div className="actions">
          {row.status === 'received' && <button disabled={busy} onClick={() => void change(row,'review')}>Iniciar análise</button>}
          {row.status === 'review' && <>
            <button disabled={busy} onClick={() => void change(row,'resolved')}>Marcar como resolvido</button>
            <button className="light" disabled={busy} onClick={() => void change(row,'closed')}>Encerrar sem solução</button>
          </>}
        </div>
      </article>)}
      <div className="actions">
        <button disabled={busy || !offset} onClick={() => refresh(offset-pageSize)}>Anterior</button>
        <button disabled={busy || offset+pageSize >= data.total} onClick={() => refresh(offset+pageSize)}>Próxima</button>
      </div>
    </>}
  </section>
}
