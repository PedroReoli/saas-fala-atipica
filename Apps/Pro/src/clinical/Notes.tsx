import { Interview } from './Interview'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, Dialog, Field, Notice } from '../../../shared/web'
import { ApiError, type Appointment, type Child, type Client } from './client'
import { draftFor, readNotes, reconcile, saveNote, type Draft, type Note } from './NotesModel'

type Props = {
  client: Client
  child: Child
  appointment: Appointment
  dirty: (value: boolean) => void
}

type Status =
  'loading' | 'ready' | 'saving' | 'checking' | 'unavailable' | 'uncertain' | 'conflict' | 'denied'

const date = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const denied = (error: unknown) => error instanceof ApiError && [401, 403, 404].includes(error.status)

function SavedNote({ note }: { note: Note }) {
  return (
    <div>
      <strong>
        Versão {note.version} · {date(note.createdAt)}
      </strong>
      <div className="muted">Autor · {note.authorId}</div>
      {note.reason && <p>Motivo da correção · {note.reason}</p>}
      <p style={{ whiteSpace: 'pre-wrap' }}>{note.text}</p>
    </div>
  )
}

export function Notes(props: Props) {
  const { appointment, child, client } = props
  if (appointment.childId !== child.id || appointment.proId !== client.user.id)
    return <Notice state="denied" />
  if (appointment.state === 'cancelled') return <Notice state="info">Atendimento cancelado.</Notice>
  if (appointment.state === 'planned')
    return <Notice state="info">Inicie o atendimento para registrar a anotação.</Notice>
  return <Editor key={JSON.stringify([client.user.id, child.id, appointment.id])} {...props} />
}

function Editor({ client, child, appointment, dirty }: Props) {
  const [status, setStatus] = useState<Status>('loading')
  const [attempt, reload] = useState(0)
  const [history, setHistory] = useState<Note[]>([])
  const [draft, setDraft] = useState<Draft>(() => draftFor())
  const [notice, setNotice] = useState('')
  const [discard, setDiscard] = useState(false)
  const lock = useRef(false)
  const current = history[0]
  const changed = draft.text !== (current?.text ?? '') || !!draft.reason || status === 'conflict'
  const ready = status === 'ready'
  const { id, childId, proId } = appointment

  useLayoutEffect(() => {
    dirty(changed)
  }, [changed, dirty])

  useEffect(() => {
    let active = true
    readNotes(client, { id, childId, proId })
      .then((rows) => {
        if (!active) return
        setHistory(rows)
        setDraft(draftFor(rows[0]))
        setStatus('ready')
      })
      .catch((error) => {
        if (active) setStatus(denied(error) ? 'denied' : 'unavailable')
      })
    return () => {
      active = false
    }
  }, [client, id, childId, proId, attempt])

  function edit(change: Partial<Draft>) {
    setNotice('')
    setDraft({ ...draft, ...change })
  }

  function discardDraft() {
    setDraft(draftFor(current))
    setStatus('ready')
    setDiscard(false)
    setNotice('')
  }

  function compare(rows: Note[]) {
    const result = reconcile(rows, draft)
    setHistory(rows)
    if (result === 'conflict') {
      setStatus('conflict')
      return
    }
    if (result === 'confirmed') {
      setDraft(draftFor(rows[0]))
      setNotice('Anotação salva e conferida no histórico. Versão ' + rows[0].version + '.')
    } else {
      setNotice('A alteração ainda não aparece no histórico. Confira o rascunho antes de salvar novamente.')
    }
    setStatus('ready')
  }

  async function persist(checkOnly: boolean) {
    if (lock.current) return
    lock.current = true
    setNotice('')
    setStatus(checkOnly ? 'checking' : 'saving')
    try {
      if (checkOnly) {
        compare(await readNotes(client, appointment))
      } else {
        try {
          compare(await saveNote(client, appointment, draft))
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 409)) throw error
          compare(await readNotes(client, appointment))
        }
      }
    } catch (error) {
      setStatus(denied(error) ? 'denied' : 'uncertain')
    } finally {
      lock.current = false
    }
  }

  if (status === 'denied') return <Notice state="denied" />
  if (status === 'loading') return <Notice state="loading">Consultando o histórico de anotações…</Notice>
  if (status === 'unavailable')
    return (
      <Notice
        state="error"
        onRetry={() => {
          setStatus('loading')
          reload((n) => n + 1)
        }}
      >
        Não foi possível consultar a versão atual. A edição está suspensa.
      </Notice>
    )

  const valid =
    draft.text.trim() !== '' &&
    draft.text.trim() !== (current?.text ?? '') &&
    (draft.version === 0 || draft.reason.trim() !== '')

  return (
    <section className="panel stack" aria-label="Anotações privadas">
      <div>
        <h2>Anotação privada</h2>
        <strong>
          {child.name} · {date(appointment.startsAt)}
        </strong>
        <p className="muted">
          Apenas você pode ler esta anotação. A família recebe somente o resumo que você liberar.
        </p>
      </div>
      {ready && <Interview text={draft.text} insert={text => edit({ text })} />}
      {notice && <Notice state={changed ? 'info' : 'success'}>{notice}</Notice>}
      {status === 'uncertain' && (
        <Notice state="error" onRetry={() => void persist(true)}>
          Não foi possível confirmar a gravação. O rascunho está nesta tela. Tentar novamente consulta o
          histórico sem reenviar.
        </Notice>
      )}
      {status === 'checking' && <Notice state="loading">Conferindo a versão registrada…</Notice>}
      {status === 'conflict' && current && (
        <div className="stack">
          <Notice state="error">
            Outra versão foi registrada. Compare o texto salvo com seu rascunho antes de continuar.
          </Notice>
          <SavedNote note={current} />
        </div>
      )}
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault()
          if (ready && valid) void persist(false)
        }}
      >
        <Field
          label={status === 'conflict' ? 'Seu rascunho' : 'Texto da anotação'}
          hint={draft.version ? 'Base da edição · versão ' + draft.version : 'Primeira versão'}
        >
          <textarea
            required
            rows={7}
            maxLength={8000}
            readOnly={!ready}
            autoComplete="off"
            spellCheck={false}
            value={draft.text}
            onChange={(event) => edit({ text: event.target.value })}
          />
        </Field>
        {draft.version > 0 && (
          <Field label="Motivo da correção" hint="A versão anterior permanece no histórico.">
            <input
              required
              maxLength={300}
              autoComplete="off"
              spellCheck={false}
              readOnly={!ready}
              value={draft.reason}
              onChange={(event) => edit({ reason: event.target.value })}
            />
          </Field>
        )}
        {status === 'conflict' && current ? (
          <div className="row">
            <Button
              onClick={() => {
                edit({ version: current.version })
                setStatus('ready')
              }}
            >
              Revisar rascunho sobre a versão {current.version}
            </Button>
            <Button variant="secondary" onClick={() => setDiscard(true)}>
              Usar a versão salva
            </Button>
          </div>
        ) : (
          <div className="row">
            <Button type="submit" busy={status === 'saving'} disabled={!ready || !valid}>
              {draft.version ? 'Salvar correção' : 'Salvar anotação'}
            </Button>
            {changed && ready && (
              <Button variant="secondary" onClick={() => setDiscard(true)}>
                Descartar alterações
              </Button>
            )}
          </div>
        )}
      </form>
      <Dialog open={discard} title="Descartar seu rascunho?" onClose={() => setDiscard(false)}>
        <p>O texto ainda não salvo de {child.name} será perdido. O histórico permanece intacto.</p>
        <div className="row">
          <Button variant="secondary" onClick={() => setDiscard(false)}>
            Manter rascunho
          </Button>
          <Button variant="danger" onClick={discardDraft}>
            Descartar rascunho
          </Button>
        </div>
      </Dialog>
      {history.length > 0 && (
        <details>
          <summary>Histórico de versões ({history.length})</summary>
          {history.map((note) => (
            <SavedNote key={note.version} note={note} />
          ))}
        </details>
      )}
    </section>
  )
}
