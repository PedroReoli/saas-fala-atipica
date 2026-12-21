import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'

const report = z.strictObject({
  open: z.int(), reviewing: z.int(), oldest: z.iso.datetime().nullable(), refusals: z.int(),
  items: z.array(z.strictObject({
    id: z.int(), at: z.iso.datetime(), action: z.string(), requestId: z.string().nullable(),
    source: z.enum(['admin', 'account', 'system']),
  })),
  next: z.int().nullable(),
})
const sources = { admin: 'Administração', account: 'Conta', system: 'Sem identidade' }
const groups = { security: 'Acessos e autenticação', support: 'Atendimento profissional', denial: 'Recusas', privacy: 'Privacidade', commercial: 'Licenças e patrocínios', all: 'Todos os eventos' }

export function PrivacyAudit({ request }: { request: Request }) {
  const [result, setResult] = useState<z.infer<typeof report>>()
  const [error, setError] = useState('')
  const [query, filter] = useState({ group: 'denial', correlation: '', before: 0 })
  useEffect(() => {
    let current = true
    setError('')
    setResult(undefined)
    const params = new URLSearchParams({ group: query.group })
    if (query.correlation) params.set('correlation', query.correlation)
    if (query.before) params.set('before', String(query.before))
    request('privacy-audit?' + params, report)
      .then(value => { if (current) setResult(value) })
      .catch(e => { if (current) setError(e.message) })
    return () => { current = false }
  }, [request, query])
  return <>
    <section className="card">
      <h2>Privacidade e segurança</h2>
      <p>Indicadores gerais da fila e recusas nas últimas 24 horas. Os filtros abaixo se aplicam somente à trilha.</p>
      {result && <div className="stats">
        <article>Pedidos recebidos<strong>{result.open}</strong></article>
        <article>Em análise<strong>{result.reviewing}</strong></article>
        <article>Recusas em 24 h<strong>{result.refusals}</strong></article>
      </div>}
      {result?.oldest && <p>Pedido pendente mais antigo de {new Date(result.oldest).toLocaleString('pt-BR')}.</p>}
    </section>
    <section className="card">
      <h2>Investigar eventos</h2>
      <form onSubmit={e => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        filter({ group: String(form.get('group')), correlation: String(form.get('correlation')).trim(), before: 0 })
      }}>
        <label>Categoria<select name="group">{Object.entries(groups).map(([value, label]) =>
          <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Identificador da requisição (opcional)<input name="correlation" maxLength={36} placeholder="UUID do atendimento técnico" /></label>
        <button>Consultar trilha</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!result && !error && <p role="status">Consultando…</p>}
      {result && !result.items.length && <p>Nenhum evento para estes filtros.</p>}
      <ul>{result?.items.map(item => <li key={item.id}>
        <div>{item.action}<small>{sources[item.source]}</small></div>
        <small>{item.requestId ?? 'Sem correlação'}</small>
        <time dateTime={item.at}>{new Date(item.at).toLocaleString('pt-BR')}</time>
      </li>)}</ul>
      {result?.next && <button onClick={() => filter({ ...query, before: result.next ?? 0 })}>Ver anteriores</button>}
    </section>
  </>
}
