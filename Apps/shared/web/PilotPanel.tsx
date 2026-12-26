import { useEffect, useRef, useState } from 'react'
import { Button, Dialog, Field } from './index'
import { categories, parsePilot, states, statuses, type Pilot } from './pilotModel'
import type { transport } from './http'

export function PilotPanel({client}:{client: ReturnType<typeof transport>}) {
  const [open, show] = useState(false)
  const [data, set] = useState<Pilot>()
  const [notice, tell] = useState('')
  const [busy, wait] = useState(false)
  const pending = useRef<{key:string; requestId:string} | undefined>(undefined)
  const ticket = useRef(0)
  useEffect(() => {
    const id = ++ticket.current
    void client.request('/beta').then(parsePilot).then(value => {
      if (ticket.current === id) set(value)
    }).catch(() => {
      if (ticket.current === id) tell('Abra o painel para consultar seu convite.')
    })
    return () => {ticket.current++}
  }, [client])

  async function run(action?:'accept'|'decline'|'leave'|'feedback', form?:FormData) {
    if (busy) return
    if (action === 'leave' && !window.confirm('Sair do piloto? As avaliações já enviadas permanecem registradas.')) return
    const id = ++ticket.current
    wait(true)
    tell('')
    try {
      let body:object|undefined = action ? {action, revision:data?.revision} : undefined
      if (form) {
        const category = form.get('category')
        const rating = Number(form.get('rating'))
        const key = JSON.stringify([data?.revision, category, rating])
        if (pending.current?.key !== key) pending.current = {key, requestId:crypto.randomUUID()}
        body = {...body,category,rating,requestId:pending.current.requestId}
      }
      const next = parsePilot(await client.request('/beta', action?'POST':'GET',body))
      if (ticket.current !== id) return
      set(next)
      if (action) pending.current = undefined
      if (form) tell('Avaliação enviada. Obrigado por participar!')
    } catch {
      set(undefined)
      tell('Sem confirmação. Atualize e confira o histórico antes de tentar novamente.')
    } finally { if (ticket.current === id) wait(false) }
  }

  return <>
    <Button variant="secondary" onClick={() => {show(true); void run()}}>
      {data?.state === 'invited' ? 'Convite para o piloto' : 'Piloto e avaliações'}
    </Button>
    <Dialog open={open} title="Piloto e avaliações" onClose={() => show(false)}>
      {notice && <p role="status">{notice}</p>}
      {busy && <p role="status">Consultando o piloto…</p>}
      {!busy && !data && <Button onClick={() => void run()}>Atualizar painel</Button>}
      {data && <>
        <p>{states[data.state]}</p>
        {data.state === 'invited' && <div className="row">
          <Button disabled={busy} onClick={() => void run('accept')}>Aceitar convite do piloto</Button>
          <Button disabled={busy} variant="secondary" onClick={() => void run('decline')}>Recusar piloto</Button>
        </div>}
        {data.state === 'active' && <form className="stack" onSubmit={event => {
          event.preventDefault()
          void run('feedback', new FormData(event.currentTarget))
        }}>
          <Field label="O que deseja avaliar?"><select name="category" required disabled={busy} defaultValue="">
            <option value="" disabled>Escolha o tema</option>
            {Object.entries(categories).map(([id,title]) => <option key={id} value={id}>{title}</option>)}
          </select></Field>
          <Field label="Nota de 1 (muito ruim) a 5 (excelente)"><select name="rating" required disabled={busy} defaultValue="">
            <option value="" disabled>Escolha a nota</option>
            {[1,2,3,4,5].map(n => <option key={n}>{n}</option>)}
          </select></Field>
          <p>Até dez avaliações em 24 horas.</p>
          <Button type="submit" disabled={busy}>Enviar avaliação</Button>
          <Button variant="secondary" disabled={busy} onClick={() => void run('leave')}>Sair do piloto</Button>
        </form>}
        {!!data.items.length && <><h3>Últimas avaliações</h3>
          {data.items.map(row => <p key={row.id}>{new Date(row.created).toLocaleDateString('pt-BR')} · {categories[row.category]} · {row.rating}/5 · {statuses[row.status]}</p>)}
        </>}
      </>}
    </Dialog>
  </>
}
