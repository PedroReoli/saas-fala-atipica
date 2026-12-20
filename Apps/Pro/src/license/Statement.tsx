import { useState, useEffect } from 'react'
import { z } from 'zod'
import { Button, Notice } from '../../../shared/web'
import { message, type Client } from '../clinical/client'
import { contact, type License } from './model'

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const states = { open: 'Em aberto', overdue: 'Em atraso', paid: 'Paga', void: 'Cancelada' }
const schema = z.object({
  items: z.array(z.object({
    id: z.uuid(), cents: z.int().positive(), due: z.iso.date(),
    state: z.enum(['open', 'overdue', 'paid', 'void']),
  })),
})
const limit = 12

function History({ client }: { client: Client }) {
  const [data, setData] = useState<z.infer<typeof schema>>()
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)
  function load(index: number) {
    setData(undefined)
    setError('')
    setPage(index)
    setRevision(n => n + 1)
  }
  useEffect(() => {
    let current = true
    client.request('/pro/invoices?limit=' + limit + '&offset=' + page * limit)
      .then(raw => { if (current) setData(schema.parse(raw)) })
      .catch(cause => { if (current) setError(message(cause)) })
    return () => { current = false }
  }, [client, page, revision])
  if (error) return <Notice state="error" onRetry={() => load(page)}>{error}</Notice>
  if (!data) return <Notice state="loading" />
  return <div className="stack">
    <p>Vencimentos em UTC. A confirmação do pagamento é manual.</p>
    {!data.items.length && <p>Nenhuma fatura nesta página.</p>}
    {data.items.map(item => <p key={item.id}>
      {item.due.split('-').reverse().join('/')} · {money.format(item.cents / 100)} · {states[item.state]}
    </p>)}
    <div className="row">
      <Button variant="secondary" disabled={!page} onClick={() => load(page - 1)}>Anterior</Button>
      <Button variant="secondary" disabled={data.items.length < limit} onClick={() => load(page + 1)}>Próxima</Button>
      <a href={contact}>Falar sobre renovação ou pagamento</a>
    </div>
  </div>
}

export function Statement({ client, license }: { client: Client; license: License }) {
  const [expanded, setExpanded] = useState(false)
  return <details className="panel" onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary>Minha assinatura e faturas{license.overdueCents ? ' · Em atraso ' + money.format(license.overdueCents / 100) : ''}</summary>
    {license.status === 'active' && license.expiresAt && <p>
      Vigência até {license.expiresAt.slice(0,10).split('-').reverse().join('/')} UTC
      {license.monthlyCents != null && ' · ' + money.format(license.monthlyCents / 100) + ' por mês'}
    </p>}
    {expanded && <History client={client} />}
  </details>
}
