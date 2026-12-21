import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'

const topics = { accessibility: 'Jogos acessíveis', training: 'Formação de equipes', pilot: 'Piloto institucional' }
const row = z.strictObject({
  id: z.uuid(), email: z.email(), project: z.enum(['accessibility', 'training', 'pilot']),
  period: z.string(), materials: z.int(), workshops: z.int(), published: z.boolean(), version: z.int(),
})
const list = z.strictObject({ items: z.array(row), total: z.int() })
type Entry = z.infer<typeof row>

export function Sponsorship({ request }: { request: Request }) {
  const [data, setData] = useState<z.infer<typeof list>>()
  const [offset, page] = useState(0)
  const [revision, reload] = useState(0)
  const [editing, edit] = useState<Entry>()
  const [error, report] = useState('')
  const [notice, announce] = useState('')
  const [busy, lock] = useState(false)
  useEffect(() => {
    let current = true
    setData(undefined)
    report('')
    request('sponsorships?offset=' + offset, list)
      .then(value => { if (current) setData(value) })
      .catch(e => { if (current) report(e.message) })
    return () => { current = false }
  }, [request, offset, revision])
  async function save(payload: object, entry?: Entry, withdraw = false) {
    if (busy) return
    lock(true)
    report('')
    announce('')
    try {
      await request('sponsorships' + (entry ? '/' + entry.id : ''), row,
        entry ? { version: entry.version, ...payload } : payload, entry ? 'PATCH' : 'POST')
      announce(withdraw ? 'Boletim retirado do portal.' : 'Boletim publicado para a conta indicada.')
      edit(undefined)
      page(0)
      reload(v => v + 1)
    } catch (e) {
      report(e instanceof Error ? e.message : 'Publicação não confirmada.')
    } finally { lock(false) }
  }
  return <>
    <section className="card">
      <h2>Patrocínios</h2>
      <p>Registre apenas entregas conferidas do trimestre. O boletim fica visível para uma conta de gestão no aplicativo Institution. Nenhum dado clínico é consultado.</p>
      <form key={editing?.id ?? revision} onSubmit={e => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const metrics = { materials: Number(form.get('materials')), workshops: Number(form.get('workshops')) }
        if (!confirm('Publicar estes totais para ' + (editing?.email ?? form.get('email')) + '?')) return
        void save(editing ? { ...metrics, action: 'publish' } : {
          ...metrics, email: form.get('email'), project: form.get('project'), period: form.get('period'),
        }, editing)
      }}>
        {editing ? <p>{editing.email} · {topics[editing.project]} · {editing.period}</p> : <>
          <label>E-mail da conta de gestão<input required type="email" name="email" maxLength={254} /></label>
          <label>Projeto<select name="project">{Object.entries(topics).map(([id, name]) =>
            <option key={id} value={id}>{name}</option>)}</select></label>
          <label>Trimestre (AAAA-T1 a AAAA-T4)<input name="period" required pattern="20[0-9]{2}-T[1-4]" placeholder="2026-T4" /></label>
        </>}
        <label>Materiais entregues<input required name="materials" type="number" min={0} max={100000} defaultValue={editing?.materials} /></label>
        <label>Oficinas realizadas<input required name="workshops" type="number" min={0} max={100000} defaultValue={editing?.workshops} /></label>
        <button disabled={busy}>Publicar boletim</button>
        {editing && <button type="button" className="light" onClick={() => edit(undefined)}>Cancelar</button>}
      </form>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error} Confira a conta e atualize a lista antes de repetir.</p>}
    </section>
    <section className="card">
      <div className="actions"><h2>Boletins</h2><button className="light" onClick={() => { edit(undefined); reload(v => v + 1) }}>Atualizar lista</button></div>
      {!data && !error && <p role="status">Consultando…</p>}
      {data && !data.total && <p>Nenhum boletim cadastrado.</p>}
      <ul>{data?.items.map(item => <li key={item.id}>
        <div>{topics[item.project]} · {item.period}<small>{item.email}</small></div>
        <div>{item.published ? 'Publicado' : 'Retirado'}<small>{item.materials} materiais · {item.workshops} oficinas</small></div>
        <div className="buttons">
          <button disabled={busy} onClick={() => { edit(item); window.scrollTo(0, 0) }}>{item.published ? 'Editar' : 'Republicar'}</button>
          {item.published && <button className="light" disabled={busy} onClick={() => {
            if (confirm('Retirar o boletim do portal?')) void save({ action: 'withdraw' }, item, true)
          }}>Retirar</button>}
        </div>
      </li>)}</ul>
      <div className="actions">
        <button disabled={!offset || busy} onClick={() => page(offset - 20)}>Anterior</button>
        <button disabled={!data || offset + 20 >= data.total || busy} onClick={() => page(offset + 20)}>Próxima</button>
      </div>
    </section>
  </>
}
