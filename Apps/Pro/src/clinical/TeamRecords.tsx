import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Client, type Child } from './client'
import { teamDraft } from './followupModel'
import { ideas } from './activityLibrary'

const types = {
  plan: ['Plano conjunto', 'Objetivo comum', 'Contribuições de cada área', 'Responsáveis e data de revisão'],
  meeting: ['Atas e encaminhamentos', 'Data e participantes', 'Pauta e decisões', 'Encaminhamento, responsável e prazo'],
  activity: ['Biblioteca de atividades', 'Nome da atividade', 'Como realizar', 'Materiais e adaptações'],
}
type Kind = keyof typeof types
const page = z.strictObject({
  items: z.array(z.strictObject({
    seq: z.int().positive(), content: z.string(), sender: z.string(), sentAt: z.iso.datetime(),
  })).max(20),
})
const empty = () => ({ title: '', detail: '', action: '', requestId: crypto.randomUUID() })
type Props = {
  path: string
  client: Client
  peer: Child
  dirty: (editing: boolean) => void
  close: () => void
}

export function TeamRecords({ path, client, peer, dirty, close }: Props) {
  const [kind, select] = useState<Kind>('plan')
  const [draft, edit] = useState(empty)
  const [before, cursor] = useState<number>()
  const [rows, show] = useState<z.infer<typeof page>['items']>()
  const [reload, refresh] = useState(0)
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [feedback, notify] = useState('')
  const changed = !!(draft.title || draft.detail || draft.action)
  const headings = types[kind]

  useEffect(() => {
    let ticket = 0
    let timer: number | undefined
    const read = async () => {
      clearTimeout(timer)
      const current = ++ticket
      if (document.hidden) {
        show(undefined)
        return
      }
      try {
        const result = page.parse(await client.request(path + '?kind=' + kind + (before ? '&before=' + before : '')))
        if (ticket !== current) return
        show(result.items)
        timer = window.setTimeout(read, 30000)
      } catch (e) {
        if (ticket === current) {
          show(undefined)
          fail(message(e))
        }
      }
    }
    document.addEventListener('visibilitychange', read)
    void read()
    return () => {
      ticket++
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [path, client, kind, before, reload])

  function load(seq?: number) {
    show(undefined)
    cursor(seq)
    fail('')
    refresh(n => n + 1)
  }
  function discard() {
    return !changed || confirm('Descartar o registro ainda não enviado?')
  }
  function change(fields: Partial<ReturnType<typeof empty>>) {
    const next = { ...draft, ...fields, requestId: crypto.randomUUID() }
    edit(next)
    dirty(!!(next.title || next.detail || next.action))
    notify('')
  }
  async function save() {
    if (busy || !rows) return
    lock(true)
    fail('')
    try {
      z.strictObject({ requestId: z.literal(draft.requestId) })
        .parse(await client.request(path, 'POST', { kind, ...draft }))
      edit(empty())
      dirty(false)
      notify('Registro publicado na conversa com ' + peer.name + '.')
      load()
    } catch (e) {
      show(undefined)
      fail(message(e))
    } finally {
      lock(false)
    }
  }

  return <div className="stack">
    <div className="row between">
      <h3>Coordenação com {peer.name}</h3>
      <Button disabled={busy} variant="secondary" onClick={() => { if (discard()) close() }}>Voltar à equipe</Button>
    </div>
    <p>Somente esta dupla lê os registros na conversa. Não inclua dados de outras crianças. O envio não altera o plano da família nem cria uma tarefa no Kids.</p>
    <div className="row">
      {(Object.keys(types) as Kind[]).map(key => <Button key={key} disabled={busy}
        variant={key === kind ? 'primary' : 'secondary'} aria-pressed={key === kind} onClick={() => {
          if (key === kind || !discard()) return
          dirty(false)
          edit(empty())
          select(key)
          notify('')
          load()
        }}>{types[key][0]}</Button>)}
    </div>
    {error && <Notice state="error" onRetry={() => load(before)}>{error}</Notice>}
    {feedback && <Notice state="success">{feedback}</Notice>}
    {!rows ? (!error && <Notice state="loading" />) : <>
      <form className="practice-card stack" onSubmit={e => { e.preventDefault(); void save() }}>
        {kind === 'activity' && <Field label="Partir de uma ideia">
          <select value="" disabled={busy} onChange={e => {
            const idea = ideas.find(item => item.game === e.target.value)
            if (idea && discard()) change({ title: idea.goal, detail: idea.guidance, action: '' })
          }}>
            <option value="">Escolha para preencher o rascunho</option>
            {ideas.map(idea => <option key={idea.game} value={idea.game}>{idea.goal}</option>)}
          </select>
        </Field>}
        {(['title','detail','action'] as const).map((field,i) => <Field key={field} label={headings[i+1]}>
          {field === 'detail' ?
            <textarea rows={4} required disabled={busy} maxLength={550} autoComplete="off" spellCheck={false}
              value={draft.detail} onChange={e => change({ detail: e.target.value.replace(/[\r\n\t]+/g, ' ') })} /> :
            <input required disabled={busy} maxLength={field === 'title' ? 100 : 220}
              value={draft[field]} autoComplete="off" onChange={e => change({ [field]: e.target.value })} />}
        </Field>)}
        <Button type="submit" busy={busy} disabled={!draft.title.trim() || !draft.detail.trim() || !draft.action.trim()}>
          Publicar para {peer.name}
        </Button>
      </form>
      {!rows.length && <Notice state="empty">Sem registros nesta página.</Notice>}
      {rows.map(item => {
        const copy = teamDraft(kind, item.content)
        return <article className="entry" key={item.seq}>
          <strong>{item.sender === client.user.id ? 'Você' : peer.name} · {new Date(item.sentAt).toLocaleString('pt-BR')}</strong>
          <p style={{ whiteSpace: 'pre-wrap' }}>{item.content}</p>
          {copy && <Button variant="secondary" disabled={busy} onClick={() => {
            if (!discard()) return
            change(copy)
            notify(kind === 'plan'
              ? 'Plano no rascunho. Revise as contribuições e indique responsáveis e nova data. O registro anterior será preservado.'
              : 'Atividade no rascunho. Revise antes de publicar.')
          }}>{kind === 'plan' ? 'Revisar plano em novo rascunho' : 'Adaptar atividade'}</Button>}
        </article>
      })}
      <div className="row">
        {rows.length === 20 && <Button variant="secondary" disabled={busy} onClick={() => load(rows.at(-1)?.seq)}>Registros anteriores</Button>}
        <Button variant="secondary" disabled={busy} onClick={() => load()}>Atualizar registros</Button>
      </div>
    </>}
  </div>
}
