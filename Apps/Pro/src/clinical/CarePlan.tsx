import { BoardBuilder } from './BoardBuilder'
import { ActivitySheets } from './HomePractice'
import { Difficulty } from './Difficulty'
import { Observations } from './Observations'
import { useEffect, useRef, useState } from 'react'
import { Button, Field, Notice } from '../../../shared/web'
import { ApiError, message, type Child, type Client } from './client'
import { ideas } from './activityLibrary'
import { activityNames, confirmGoal, draft, history, plan, states, type Goal } from './careModel'

type Props = { child: Child; client: Client; dirty: (changed: boolean) => void; guard: () => boolean }

export function CarePlan({ child, client, dirty, guard }: Props) {
  const path = '/children/' + encodeURIComponent(child.id) + '/care-plan/goals'
  const [versions, setVersions] = useState<Goal[]>()
  const [author, filter] = useState('')
  const [choice, choose] = useState('')
  const idea = ideas.find(item => item.game === choice)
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
      const mine = items.find(g => g.proId === client.user.id)
      setCurrent(draft(mine))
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
    setVersions(undefined)
    filter('')
    setRows(undefined)
    refresh(n => n + 1)
  }

  function selectPosition(slot: number) {
    if (!rows || busy || current.slot === slot || !guard()) return
    choose('')
    dirty(false)
    setVersions(undefined)
    setError('')
    setSuccess('')
    setCurrent(draft(rows.find(g => g.proId === client.user.id && g.slot === slot), slot))
  }

  async function showHistory() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const raw = await client.request(path + '/history?slot=' + current.slot)
      if (!mounted.current) return
      const { items } = history.parse(raw)
      if (items.some(g => g.proId !== client.user.id || g.slot !== current.slot)) throw Error()
      setVersions(items)
    } catch (e) {
      if (mounted.current) setError(message(e))
    } finally {
      if (mounted.current) setBusy(false)
    }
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
      setVersions(undefined)
      setCurrent(draft(saved))
      setRows([...rows.filter(g => g.proId !== saved.proId || g.slot !== saved.slot), saved])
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
  const authors = new Map(rows.map(item => [item.proId, item.name]))
  const visible = rows.filter(item => !author || item.proId === author)
  return (
    <section className="stack">
      <div className="row between">
        <h2>Plano da equipe</h2>
        <Button variant="secondary" disabled={busy} onClick={update}>Atualizar plano</Button>
      </div>
      <Difficulty childId={child.id} client={client} />
      {!rows.length && <Notice state="empty">A equipe ainda não definiu objetivos.</Notice>}
      {authors.size > 1 && <section className="practice-card stack">
        <Field label="Objetivos por profissional">
          <select value={author} onChange={event => filter(event.target.value)}>
            <option value="">Equipe completa</option>
            {Array.from(authors, ([id, name]) => <option key={id} value={id}>
              {name}{id === client.user.id ? ' (você)' : ''}
            </option>)}
          </select>
        </Field>
        <span aria-live="polite">
          Em andamento · {visible.filter(item => item.status === 'active').length}
          {' / '}Concluídos · {visible.filter(item => item.status === 'completed').length}
          {' / '}Privados · {visible.filter(item => item.status === 'paused').length}
        </span>
        <small>Abra Equipe para combinar um plano com uma dupla autorizada. O filtro não altera seus objetivos.</small>
      </section>}
      {visible.map(row => (
        <article key={row.proId + ':' + row.slot} className="panel stack">
          <strong>{row.name} · #{row.slot} · {states[row.status]}</strong>
          <h3>{row.goal}</h3>
          <p>{row.guidance}</p>
          <small>{activityNames.get(row.game)} · {new Date(row.updatedAt).toLocaleString('pt-BR')}</small>
        </article>
      ))}
      <form className="panel stack" onSubmit={event => { event.preventDefault(); void save() }}>
        <h3>Meu objetivo {current.slot} de 5</h3>
        <div className="row">
          {[1,2,3,4,5].map(slot => {
            const saved = rows.some(g => g.proId === client.user.id && g.slot === slot)
            return <Button key={slot} type="button" disabled={busy}
              variant={slot === current.slot ? 'primary' : 'secondary'} aria-pressed={slot === current.slot}
              onClick={() => selectPosition(slot)}>{saved ? 'Editar ' : 'Novo '}{slot}</Button>
          })}
        </div>
        {current.version > 0 && <>
          <Button type="button" variant="secondary" disabled={busy} aria-expanded={!!versions}
            onClick={() => versions ? setVersions(undefined) : void showHistory()}>
            {versions ? 'Ocultar versões' : 'Ver versões anteriores'}
          </Button>
          {versions && <section className="stack">
            <strong>Histórico privado · até 20 versões anteriores</strong>
            {!versions.length && <p>Esta é a primeira versão.</p>}
            {versions.map(g => <details key={g.version}>
              <summary>Versão {g.version} · {states[g.status]} · {new Date(g.updatedAt).toLocaleString('pt-BR')}</summary>
              <strong>{g.goal}</strong>
              <p>{g.guidance}</p>
              <small>{activityNames.get(g.game)}</small>
            </details>)}
          </section>}
        </>}
        <p>Escreva para a família e os demais profissionais vinculados. Mantenha informações privadas na aba Notas.</p>
        <details>
          <summary>Biblioteca de atividades para casa</summary>
          <div className="stack">
            <Field label="Ideia de atividade">
              <select value={choice} disabled={busy} onChange={e => choose(e.target.value)}>
                <option value="">Escolha uma proposta</option>
                {ideas.map(({ game, goal }) => <option value={game} key={game}>{goal}</option>)}
              </select>
            </Field>
            <ActivitySheets game={choice} disabled={busy} />
            {idea && <>
              <strong>{activityNames.get(idea.game)}</strong>
              <p>{idea.guidance}</p>
              <Button type="button" variant="secondary" disabled={busy} onClick={() => {
                if ((current.goal || current.guidance) && !window.confirm('Substituir o objetivo, a orientação e o jogo no rascunho?')) return
                change({ ...idea, status: 'paused' })
              }}>Usar como rascunho pausado</Button>
              <small>Adapte ao contexto da criança. Para compartilhar, escolha Em andamento antes de salvar.</small>
            </>}
          </div>
        </details>
        <BoardBuilder key={current.slot} disabled={busy} guidance={current.guidance} add={guidance => change({ guidance })} />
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
      {rows.filter(g=>g.proId===client.user.id && g.slot===current.slot).map(g=><Observations key={g.slot+":"+g.version} goal={g} childId={child.id} client={client}/>)}
    </section>
  )
}
