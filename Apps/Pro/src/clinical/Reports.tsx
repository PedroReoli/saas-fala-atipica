import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Dialog, Field, Notice } from '../../../shared/web'
import { ApiError, childSchema, type Appointment, type Child, type Client } from './client'
import { ReportGuide, ReviewedAction } from './ReportGuide'
import { summaryLimit } from './ReportModels'
import { readReports, saveReport, type Change, type Draft } from './ReportsData'

type Props = { client: Client; child: Child; appointment: Appointment; dirty: (value: boolean) => void }
type Snapshot = Awaited<ReturnType<typeof readReports>> & { contacts: Child[] }
const date = (value: string) => new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const empty = { summary: '', guidance: '', reason: '' }
const denied = (e: unknown) => e instanceof ApiError && [401, 403, 404].includes(e.status)

function Preview({ summary, guidance }: { summary: string; guidance: string | null }) {
  return (
    <div className="stack">
      <strong>Resumo</strong>
      <div style={{ whiteSpace: 'pre-wrap' }}>{summary}</div>
      {guidance && (
        <>
          <strong>Orientação para a família</strong>
          <div style={{ whiteSpace: 'pre-wrap' }}>{guidance}</div>
        </>
      )}
    </div>
  )
}

export function Reports(props: Props) {
  const { client, child, appointment } = props
  if (appointment.childId !== child.id || appointment.proId !== client.user.id) return <Notice state="denied" />
  if (appointment.state !== 'finished')
    return <Notice state="info">Conclua o atendimento para criar o relatório.</Notice>
  return <ReportEditor key={JSON.stringify([client.user.id, child.id, appointment.id])} {...props} />
}

function ReportEditor({ client, child, appointment, dirty }: Props) {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [draft, setDraft] = useState<Draft>()
  const [pending, setPending] = useState('')
  const [recipient, setRecipient] = useState('')
  const [confirm, setConfirm] = useState<Change>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const sequence = useRef({ ticket: 0 })
  const [discard, setDiscard] = useState(false)
  const saving = useRef(false)
  const current = snapshot?.current
  const label = (person: Child) =>
    snapshot?.contacts.some((other) => other.id !== person.id && other.name === person.name)
      ? person.name + ' · ' + person.id
      : person.name
  const contact = snapshot?.contacts.find((person) => person.id === recipient)
  const previous = snapshot?.contacts.find((person) => person.id === current?.tutorId)

  const load = useCallback(
    async (compare: boolean) => {
      const ticket = ++sequence.current.ticket
      setError('')
      setNotice('')
      setBusy(true)
      try {
        const [records, contacts] = await Promise.all([
          readReports({ client, childId: child.id, appointmentId: appointment.id }),
          client.list<unknown>('/children/' + encodeURIComponent(child.id) + '/contacts'),
        ])
        if (ticket !== sequence.current.ticket) return
        setSnapshot({ ...records, contacts: contacts.map((person) => childSchema.parse(person)) })
        setRecipient('')
        setReview(compare)
        setBlocked(false)
      } catch (e) {
        if (ticket !== sequence.current.ticket) return
        setSnapshot(undefined)
        setBlocked(denied(e))
        setError(
          denied(e)
            ? 'Acesso indisponível. Confira sua sessão e o vínculo.'
            : 'Não foi possível conferir o relatório.',
        )
      } finally {
        if (ticket === sequence.current.ticket) setBusy(false)
      }
    },
    [client, child.id, appointment.id],
  )

  useEffect(() => {
    const work = sequence.current
    void load(false)
    return () => {
      work.ticket++
    }
  }, [load])

  function edit(value?: Draft) {
    setDraft(value)
    setPending('')
    dirty(!!value)
    setNotice('')
    setError('')
    setReview(false)
    setRecipient('')
  }

  async function persist(change: Change) {
    if (saving.current || !snapshot) return
    saving.current = true
    const ticket = ++sequence.current.ticket
    setBusy(true)
    setConfirm(undefined)
    setNotice('')
    setError('')
    try {
      const saved = await saveReport({ client, childId: child.id, appointmentId: appointment.id }, change)
      if (ticket !== sequence.current.ticket) return
      setSnapshot({ ...snapshot, current: saved })
      edit(undefined)
      setNotice(
        {
          create: 'Relatório salvo. O conteúdo ainda é privado.',
          correct: 'Correção salva. Revise antes de compartilhar de novo.',
          share: 'Acesso liberado para ' + contact?.name + '.',
          revoke: 'Acesso ao relatório revogado.',
        }[change.action],
      )
    } catch (e) {
      if (ticket !== sequence.current.ticket) return
      if (denied(e)) {
        setBlocked(true)
        setSnapshot(undefined)
        setError('Acesso indisponível. Confira sua sessão, o vínculo e o destinatário.')
      } else {
        setError(
          e instanceof ApiError && e.status === 409
            ? 'O relatório mudou. Consulte a última versão antes de continuar.'
            : 'Não foi possível confirmar a gravação. Confira a versão no servidor antes de repetir.',
        )
      }
    } finally {
      saving.current = false
      if (ticket === sequence.current.ticket) setBusy(false)
    }
  }

  const context = (
    <div>
      <h2>Relatório do atendimento</h2>
      <p className="muted">
        {child.name} · {date(appointment.startsAt)}
      </p>
    </div>
  )
  if (!snapshot)
    return (
      <section className="panel stack">
        {context}
        {error ? (
          <Notice state={blocked ? 'denied' : 'error'} onRetry={() => void load(!!draft)}>
            {error}
          </Notice>
        ) : (
          <Notice state="loading" />
        )}
      </section>
    )

  const valid = !pending.trim() && draft?.summary.trim() && (!current || draft.reason.trim())
  return (
    <section className="panel stack">
      {context}
      {notice && <Notice state="success">{notice}</Notice>}
      {error && (
        <>
          <Notice state="error">
            {error} {draft && 'Seu texto foi mantido.'}
          </Notice>
          <Button variant="secondary" onClick={() => void load(!!draft)}>
            Conferir versão no servidor
          </Button>
        </>
      )}
      {busy && <Notice state="loading">Conferindo os dados do relatório…</Notice>}
      {current && (!draft || review) && (
        <>
          <div className="row">
            <span className="tag">Versão {current.version}</span>
            <span>
              {current.tutorId
                ? 'Compartilhado com ' + (previous ? label(previous) : 'responsável vinculado')
                : 'Privado'}
            </span>
          </div>
          <Preview {...current} />
          <small className="muted">Atualizado em {date(current.updatedAt)}</small>
        </>
      )}
      {draft ? (
        <>
          {review && (
            <Notice state="info">
              {current
                ? 'Compare seu rascunho com a versão acima.'
                : 'Não há relatório salvo para este atendimento.'}{' '}
              Retomar a edição não altera o relatório.
            </Notice>
          )}
          <p className="muted">
            Escreva uma devolutiva para a família com base no que você observou. O modelo não gera diagnósticos nem
            substitui documentos formais da sua profissão.
          </p>
          <ReportGuide
            summary={draft.summary}
            pending={pending}
            setPending={setPending}
            disabled={!!error || busy || review}
            append={(summary) => setDraft({ ...draft, summary })}
          />
          <Field
            label={review ? 'Seu rascunho' : 'Resumo para a família'}
            hint={`Inclua apenas o conteúdo que poderá ser compartilhado. ${summaryLimit - draft.summary.length} caracteres disponíveis.`}
          >
            <textarea
              required
              maxLength={summaryLimit}
              rows={5}
              readOnly={!!error || busy || review}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
            />
          </Field>
          <Field label="Orientação para a família (opcional)">
            <textarea
              maxLength={2000}
              rows={3}
              value={draft.guidance}
              readOnly={!!error || busy || review}
              onChange={(e) => setDraft({ ...draft, guidance: e.target.value })}
            />
          </Field>
          {current && (
            <Field
              label="Motivo da correção"
              hint="Visível apenas no histórico profissional. A correção encerra o compartilhamento atual."
            >
              <input
                required
                maxLength={300}
                value={draft.reason}
                readOnly={!!error || busy || review}
                onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
              />
            </Field>
          )}
          {!error && (
            <div className="row">
              {review ? (
                <Button disabled={busy} onClick={() => setReview(false)}>
                  Retomar edição
                </Button>
              ) : (
                <Button
                  disabled={!valid || busy}
                  onClick={() =>
                    setConfirm(current ? { action: 'correct', current, draft } : { action: 'create', draft })
                  }
                >
                  Pré-visualizar relatório
                </Button>
              )}
              <Button disabled={busy} variant="secondary" onClick={() => setDiscard(true)}>
                Descartar rascunho
              </Button>
            </div>
          )}
        </>
      ) : (
        !error &&
        !busy && (
          <>
            {current ? (
              <>
                <div className="row">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      edit({ summary: current.summary, guidance: current.guidance ?? '', reason: '' })
                    }
                  >
                    Corrigir relatório
                  </Button>
                  {current.tutorId && (
                    <Button variant="danger" onClick={() => setConfirm({ action: 'revoke', current })}>
                      Revogar acesso
                    </Button>
                  )}
                </div>
                {snapshot.contacts.length ? (
                  <>
                    <Field label="Responsável que receberá o relatório">
                      <select value={recipient} onChange={(e) => setRecipient(e.target.value)}>
                        <option value="">Escolha o destinatário</option>
                        {snapshot.contacts.map((person) => (
                          <option key={person.id} value={person.id}>
                            {label(person)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Button
                      disabled={!contact || recipient === current.tutorId}
                      onClick={() => setConfirm({ action: 'share', current, tutorId: recipient })}
                    >
                      Revisar compartilhamento
                    </Button>
                  </>
                ) : (
                  <Notice state="empty">Vincule um responsável para compartilhar este relatório.</Notice>
                )}
              </>
            ) : (
              <>
                <p>Ainda não há relatório para este atendimento.</p>
                <Button onClick={() => edit(empty)}>Criar relatório</Button>
              </>
            )}
          </>
        )
      )}
      {!!snapshot.others.length && (
        <details>
          <summary>
            Outros relatórios de {child.name} ({snapshot.others.length})
          </summary>
          {snapshot.others.map((item) => (
            <details key={item.id}>
              <summary>
                Atualizado em {date(item.updatedAt)} · Versão {item.version}
              </summary>
              <Preview {...item} />
            </details>
          ))}
        </details>
      )}
      <Dialog open={discard} title="Descartar rascunho?" onClose={() => setDiscard(false)}>
        <p>As alterações ainda não salvas serão perdidas.</p>
        <Button
          variant="danger"
          onClick={() => {
            setDiscard(false)
            edit(undefined)
          }}
        >
          Confirmar descarte
        </Button>
      </Dialog>
      <Dialog
        open={!!confirm}
        title={confirm?.action === 'revoke' ? 'Revogar acesso' : 'Prévia do relatório'}
        onClose={() => setConfirm(undefined)}
      >
        {confirm && (
          <div className="stack">
            <strong>
              {child.name} · {date(appointment.startsAt)}
            </strong>
            {confirm.action === 'share' && (
              <>
                <strong>Destinatário · {contact && label(contact)}</strong>
                {current?.tutorId && <Notice state="info">O destinatário anterior perderá o acesso.</Notice>}
              </>
            )}
            {confirm.action === 'revoke' ? (
              <p>{previous ? label(previous) : 'O responsável'} perderá o acesso a este relatório.</p>
            ) : (
              <Preview {...('draft' in confirm ? confirm.draft : confirm.current)} />
            )}
            {confirm.action === 'revoke' ? (
              <Button variant="danger" onClick={() => void persist(confirm)}>
                Confirmar revogação
              </Button>
            ) : (
              <ReviewedAction
                sharing={confirm.action === 'share'}
                label={
                  {
                    create: 'Salvar como privado',
                    correct: 'Salvar correção como privada',
                    share: 'Confirmar compartilhamento',
                  }[confirm.action]
                }
                submit={() => void persist(confirm)}
              />
            )}
          </div>
        )}
      </Dialog>
    </section>
  )
}
