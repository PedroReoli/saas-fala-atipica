import { useEffect, useRef, useState } from 'react'
import { Button, Field, Notice } from '../../../shared/web'
import { ApiError, message, type Child, type Client } from './client'
import { activityNames, confirmGoal, draft, plan, states, type Goal } from './careModel'

type Props = { child: Child; client: Client; dirty: (changed: boolean) => void; guard: () => boolean }

export function CarePlan({ child, client, dirty, guard }: Props) {
  const path = '/children/' + encodeURIComponent(child.id) + '/care-plan'
  const [rows, setRows] = useState<Goal[]>()
  const [current, setCurrent] = useState(draft())
  const [reload, refresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    let active = true
    client.request(path).then(raw => {
      if (!active) return
      const { items } = plan.parse(raw)
      setRows(items)
      setCurrent(draft(items.find(g => g.proId === client.user.id)))
    }).catch(e => {
      if (active) setError(message(e))
    })
    return () => {
      active = false
      mounted.current = false
    }
  }, [client, path, reload])

  function update() {
    if (busy || !guard()) return
    setError('')
    setSuccess('')
    setRows(undefined)
    refresh(n => n + 1)
  }

  function change(value: Partial<typeof current>) {
    dirty(true)
    setSuccess('')
    setCurrent({ ...current, ...value })
  }

  async function save() {
    if (!rows || busy) return
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const raw = await client.request(path, 'POST', current)
      if (!mounted.current) return
      const saved = confirmGoal(raw, client.user.id, current)
      setCurrent(draft(saved))
      setRows([...rows.filter(g => g.proId !== saved.proId), saved])
      dirty(false)
      setSuccess(saved.status === 'paused' ? 'Objetivo salvo só para você.' : 'Objetivo compartilhado com a família e a equipe.')
    } catch (e) {
      if (mounted.current) setError(e instanceof ApiError && e.status === 409
        ? 'Outra sessão alterou o objetivo. Copie seu texto e atualize o plano para comparar.'
        : message(e))
    } finally {
      if (mounted.current) setBusy(false)
    }
  }
  if (!rows) return error ? <Notice state="error" onRetry={update}>{error}</Notice> : <Notice state="loading" />
  return (
    <section className="stack">
      <div className="row between">
        <h2>Plano da equipe</h2>
        <Button variant="secondary" disabled={busy} onClick={update}>Atualizar plano</Button>
      </div>
      {!rows.length && <Notice state="empty">A equipe ainda não definiu objetivos.</Notice>}
      {rows.map(row => (
        <article key={row.proId} className="panel stack">
          <strong>{row.name} · {states[row.status]}</strong>
          <h3>{row.goal}</h3>
          <p>{row.guidance}</p>
          <small>{activityNames.get(row.game)} · {new Date(row.updatedAt).toLocaleString('pt-BR')}</small>
        </article>
      ))}
      <form className="panel stack" onSubmit={event => { event.preventDefault(); void save() }}>
        <h3>Meu objetivo</h3>
        <p>Escreva para a família e os demais profissionais vinculados. Mantenha informações privadas na aba Notas.</p>
        <Field label="Objetivo">
          <input required disabled={busy} maxLength={180} value={current.goal}
            onChange={e => change({ goal: e.target.value })} />
        </Field>
        <Field label="Orientação para casa">
          <textarea required disabled={busy} maxLength={500} rows={3} value={current.guidance}
            onChange={e => change({ guidance: e.target.value })} />
        </Field>
        <Field label="Jogo sugerido">
          <select disabled={busy} value={current.game} onChange={e => change({ game: e.target.value })}>
            {[...activityNames].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </Field>
        <Field label="Situação" hint="Em andamento sugere o jogo no Kids. Concluído mantém o texto compartilhado. Pausado fica visível só para você.">
          <select disabled={busy} value={current.status} onChange={e => change({ status: e.target.value as Goal['status'] })}>
            {Object.entries(states).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </Field>
        {error && <Notice state="error">{error}</Notice>}
        {success && <Notice state="success">{success}</Notice>}
        <Button type="submit" busy={busy} disabled={!current.goal.trim() || !current.guidance.trim()}>
          {current.status === 'paused' ? 'Salvar em privado' : 'Salvar e compartilhar'}
        </Button>
      </form>
    </section>
  )
}
