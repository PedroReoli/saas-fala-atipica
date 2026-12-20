import { useRef, useState, type FormEvent } from 'react'
import { CalendarPlus, CheckCircle2 } from 'lucide-react'
import { Button, Dialog, Field, Notice } from '../../../shared/web'
import { ApiError, appointmentSchema, type Appointment, type Child, type Client } from './client'
import { localInput, localSlot, orderedVisits, stateNames, writeVisit, type Change } from './AgendaModel'

type Props = {
  client: Client
  child: Child
  appointments: Appointment[]
  refresh: () => Promise<void>
  select: (appointment: Appointment, tab: 'Notas' | 'Relatórios') => void
}
type Editor = {
  previous?: Appointment
  cancel: boolean
  start: string
  minutes: string
}

const messages = {
  create: 'Atendimento agendado.',
  start: 'Atendimento iniciado.',
  finish: 'Atendimento concluído.',
  cancel: 'Atendimento cancelado.',
  reschedule: 'Horário atualizado. A família poderá confirmar de novo.',
}

function format(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function Agenda(props: Props) {
  return <PatientSchedule key={props.child.id} {...props} />
}

function PatientSchedule({ client, child, appointments, refresh, select }: Props) {
  const [draft, setDraft] = useState<Editor>()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const lock = useRef(false)
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ')
  const rows = orderedVisits(appointments.filter(row => row.childId === child.id && row.proId === client.user.id), Date.now())
  const previous = draft?.previous
  const current = previous && rows.find(row => row.id === previous.id)
  const changed = previous && (current?.version !== previous.version || current.state !== 'planned')
  const slot = draft && !draft.cancel ? localSlot(draft.start, draft.minutes) : null
  const disabled = busy || needsRefresh

  function edit(previous?: Appointment, cancel = false) {
    setSuccess('')
    setError('')
    setDraft({
      previous, cancel,
      start: previous ? localInput(new Date(previous.startsAt)) : '',
      minutes: String(previous?.durationMinutes ?? 50),
    })
  }

  async function reconcile() {
    try {
      await refresh()
      setNeedsRefresh(false)
      return true
    } catch {
      setNeedsRefresh(true)
      setError('Não foi possível conferir a agenda. Atualize os horários antes de continuar.')
      return false
    }
  }

  async function submit(change: Change) {
    if (lock.current || needsRefresh || changed) return
    lock.current = true
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const saved = await writeVisit(client, child.id, change, value => appointmentSchema.parse(value))
      if (await reconcile()) {
        setDraft(undefined)
        setSuccess(messages[change.action] + ' ' + format(saved.startsAt))
      }
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : null
      if ([401, 403, 404].includes(status ?? 0)) {
        setError('Acesso indisponível. Confira sua sessão e o vínculo com o paciente.')
      } else if (status === 409) {
        setError('O horário está ocupado ou a agenda mudou. Confira os dados antes de tentar novamente.')
      } else {
        setError('Não foi possível confirmar a alteração. Confira a agenda antes de repetir.')
      }
      await reconcile()
    } finally {
      setBusy(false)
      lock.current = false
    }
  }

  function schedule(event: FormEvent) {
    event.preventDefault()
    if (!slot) {
      setError('Confira a duração e escolha um horário local válido e sem ambiguidade.')
      return
    }
    void submit(previous ? { action: 'reschedule', slot, previous } : { action: 'create', slot })
  }

  const failure = error && <Notice state="error" onRetry={needsRefresh ? async () => {
    if (await reconcile()) setError('')
  } : undefined}>{error}</Notice>
  const title = draft?.cancel ? 'Cancelar atendimento' : previous ? 'Reagendar atendimento' : 'Agendar atendimento'
  return (
    <section className="stack" aria-label={'Agenda de ' + child.name}>
      <div className="row">
        <Button disabled={disabled} onClick={() => edit()}><CalendarPlus size={19} aria-hidden />Agendar atendimento</Button>
        <span className="muted">Horário local · {zone}</span>
      </div>
      {!draft && failure}
      {success && <Notice state="success">{success}</Notice>}
      {!rows.length && <Notice state="empty">Nenhum atendimento para {child.name}. Agende o primeiro horário.</Notice>}
      {rows.map(item => (
        <article className="panel stack" key={item.id}>
          <div className="row">
            <h3><time dateTime={item.startsAt}>{format(item.startsAt)}</time></h3>
            <span className="tag">{stateNames[item.state]}</span>
            <span className="muted">{item.durationMinutes} min</span>
          </div>
          {item.state === 'planned' && (
            <div className="row">
              {item.confirmed && <CheckCircle2 size={18} aria-hidden />}
              {item.confirmed ? 'Presença confirmada pela família' : 'Aguardando confirmação da família'}
            </div>
          )}
          {item.state !== 'cancelled' && (
            <div className="row">
              {item.state === 'planned' ? (
                <>
                  <Button disabled={disabled} onClick={() => void submit({ action: 'start', previous: item })}>Iniciar atendimento</Button>
                  <Button variant="secondary" disabled={disabled} onClick={() => edit(item)}>Reagendar</Button>
                  <Button variant="secondary" disabled={disabled} onClick={() => edit(item, true)}>Cancelar atendimento</Button>
                </>
              ) : (
                <>
                  <Button disabled={disabled} onClick={() => select(item, 'Notas')}>Abrir notas</Button>
                  {item.state === 'started'
                    ? <Button variant="secondary" disabled={disabled} onClick={() => void submit({ action: 'finish', previous: item })}>Finalizar atendimento</Button>
                    : <Button variant="secondary" disabled={disabled} onClick={() => select(item, 'Relatórios')}>Abrir relatório</Button>}
                </>
              )}
            </div>
          )}
        </article>
      ))}
      <Dialog title={title} open={!!draft} onClose={() => {
        if (!lock.current) setDraft(undefined)
      }}>
        {draft && <div className="stack">
          <strong>{child.name}</strong>
          {previous && <span>Horário anterior · {format(previous.startsAt)} · {previous.durationMinutes} min</span>}
          {failure}
          {changed && <Notice state="info">
            {current ? 'Agenda atual · ' + format(current.startsAt) + ' · ' + current.durationMinutes + ' min · ' + stateNames[current.state]
              : 'Este atendimento não está mais disponível.'}
            {current?.state === 'planned' && !draft.cancel && (
              <Button variant="secondary" disabled={disabled} onClick={() => {
                setDraft({ ...draft, previous: current })
                setError('')
              }}>Revisar proposta com a versão atual</Button>
            )}
          </Notice>}
          {draft.cancel && previous ? (
            <>
              <p>O horário ficará livre e o cancelamento aparecerá na agenda da família.</p>
              <Button variant="danger" busy={busy} disabled={needsRefresh || changed}
                onClick={() => void submit({ action: 'cancel', previous })}>Confirmar cancelamento</Button>
            </>
          ) : (
            <form className="stack" onSubmit={schedule}>
              <Field label="Data e horário" hint={'Fuso do aparelho · ' + zone}>
                <input type="datetime-local" required value={draft.start} disabled={busy}
                  onChange={event => setDraft({ ...draft, start: event.target.value })} />
              </Field>
              <Field label="Duração em minutos" hint="De 5 a 240 minutos">
                <input type="number" min={5} max={240} step={1} required value={draft.minutes} disabled={busy}
                  onChange={event => setDraft({ ...draft, minutes: event.target.value })} />
              </Field>
              {previous?.confirmed && <Notice state="info">A mudança remove a confirmação da família.</Notice>}
              <Button type="submit" disabled={needsRefresh || changed} busy={busy}>{previous ? 'Salvar novo horário' : 'Agendar'}</Button>
            </form>
          )}
        </div>}
      </Dialog>
    </section>
  )
}
