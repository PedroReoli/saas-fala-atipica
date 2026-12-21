import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { labels, pageSize, states, subjects, topics } from '../../../shared/web/support'
import { ApiError, message, type Client } from '../clinical/client'

const ticket = z.strictObject({
  id:z.uuid(), category:z.enum(subjects), status:z.enum(states), version:z.int().min(1).max(3),
  createdAt:z.iso.datetime(), updatedAt:z.iso.datetime(),
})
const list = z.strictObject({ items:ticket.array().max(pageSize), total:z.int().nonnegative() })

export function Support({ client }: { client: Client }) {
  const [expanded, expand] = useState(false)
  return <section className="panel stack">
    <Button variant="secondary" aria-expanded={expanded} onClick={() => expand(!expanded)}>
      Atendimento profissional
    </Button>
    {expanded && <Cases client={client} />}
  </section>
}

function Cases({ client }: { client: Client }) {
  const [data, setData] = useState<z.infer<typeof list>>()
  const [offset, move] = useState(0)
  const [revision, reload] = useState(0)
  const [busy, lock] = useState(false)
  const [error, report] = useState('')
  const [notice, announce] = useState('')
  const pending = useRef(new Map<string,string>())
  function refresh(next: number) {
    report('')
    setData(undefined)
    move(next)
    reload(n => n + 1)
  }
  useEffect(() => {
    let current = true
    client.request('/pro/support?offset=' + offset)
      .then(raw => { if (current) setData(list.parse(raw)) })
      .catch(e => { if (current) report(message(e)) })
    return () => { current = false }
  }, [client, offset, revision])

  async function submit(form: FormData) {
    if (busy) return
    const category = String(form.get('category'))
    lock(true)
    report('')
    announce('')
    try {
      const requestId = pending.current.get(category) ?? crypto.randomUUID()
      pending.current.set(category, requestId)
      const saved = ticket.parse(await client.request('/pro/support','POST',{ category, requestId }))
      if (saved.category !== category) throw Error()
      pending.current.delete(category)
      announce('Protocolo ' + saved.id + ' · ' + labels[saved.status])
      refresh(0)
    } catch (e) {
      report(e instanceof ApiError && e.status === 409
        ? 'Já existe um protocolo para esse assunto. Atualize a lista para acompanhar.'
        : message(e))
    } finally { lock(false) }
  }

  return <>
    <h2>Falar com a administração</h2>
    <p>Escolha o assunto. A equipe verá seu e-mail de cadastro e o assunto, sem dados de pacientes. Acompanhe a resposta aqui.</p>
    <form className="stack" onSubmit={e => { e.preventDefault(); void submit(new FormData(e.currentTarget)) }}>
      <Field label="Assunto">
        <select name="category" required disabled={busy}>
          <option value="">Escolha um assunto</option>
          {subjects.map(key => <option key={key} value={key}>{topics[key]}</option>)}
        </select>
      </Field>
      <Button type="submit" disabled={!data} busy={busy}>Solicitar atendimento</Button>
    </form>
    {notice && <Notice state="success">{notice}</Notice>}
    {error && <Notice state="error">{error}</Notice>}
    <Button variant="secondary" disabled={busy} onClick={() => refresh(offset)}>Atualizar protocolos</Button>
    {!data && !error && <Notice state="loading" />}
    {data && <>
      {!data.items.length && <Notice state="empty">Nenhum protocolo nesta página.</Notice>}
      {data.items.map(row => <article key={row.id} className="entry stack">
        <strong>{topics[row.category]} · {labels[row.status]}</strong>
        <small>Atualizado em {new Date(row.updatedAt).toLocaleString('pt-BR')}</small>
        <small style={{ overflowWrap:'anywhere' }}>Protocolo {row.id}</small>
      </article>)}
      <div className="row">
        <Button variant="secondary" disabled={busy || !offset} onClick={() => refresh(offset-pageSize)}>Voltar página</Button>
        <Button disabled={busy || offset+pageSize >= data.total} onClick={() => refresh(offset+pageSize)}>Mais protocolos</Button>
      </div>
    </>}
  </>
}
