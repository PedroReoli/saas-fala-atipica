import { Waiting } from './Followup'
import { useEffect, useMemo, useState } from 'react'
import { Button, Dialog, Field, Notice } from '../../../shared/web'
import { childSchema, appointmentSchema, message, type Client, type Child, type Appointment } from './client'

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function Dashboard({ client, open }: { client: Client; open: (child: Child) => void }) {
  const [waiting, showWaiting] = useState(false)
  const [withoutVisit, filterVisits] = useState(false)
  const [search, setSearch] = useState('')
  const [people, setPeople] = useState<Child[]>()
  const [visits, setVisits] = useState<Appointment[]>([])
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [dialog, setDialog] = useState<'Cadastrar paciente' | 'Aceitar convite'>()
  const [issue, setIssue] = useState('')
  const [saving, setSaving] = useState(false)
  const [limit, setLimit] = useState(20)
  useEffect(() => {
    let current = true
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    Promise.all([
      client.list('/children'),
      client.list('/appointments?from=' + encodeURIComponent(today.toISOString())),
    ])
      .then(([patients, items]) => {
        if (!current) return
        const rows = appointmentSchema.array().parse(items)
        const users = childSchema.array().parse(patients)
        setPeople(users)
        setVisits(rows.filter((a) => a.proId === client.user.id && a.state !== 'cancelled'))
      })
      .catch((e) => {
        if (current) {
          setPeople(undefined)
          setVisits([])
          setError(message(e))
        }
      })
    return () => {
      current = false
    }
  }, [client, retry])
  async function submit(values: FormData) {
    if (saving) return
    setSaving(true)
    setIssue('')
    const value = String(values.get('value')).trim()
    try {
      const result =
        dialog === 'Aceitar convite'
          ? await client.request('/invitations/accept', 'POST', { code: value })
          : await client.request('/children', 'POST', { name: value })
      open(childSchema.parse(result))
    } catch (e) {
      setIssue(message(e) + ' Consulte a lista antes de repetir.')
    } finally {
      setSaving(false)
    }
  }
  const indexed = useMemo(() => people?.map(child => ({
    child,
    label: normalize(child.name),
  })), [people])
  const names = useMemo(() => new Map(people?.map(person => [person.id, person])), [people])
  const term = normalize(search.trim())
  const now = Date.now()
  const scheduled = new Set(visits.filter(v => v.state === 'planned' && Date.parse(v.startsAt) >= now)
    .map(v => v.childId))
  const filtered = indexed?.filter(({ child, label }) => (!withoutVisit || !scheduled.has(child.id)) &&
    label.includes(term))
  const today = new Date().toDateString()
  const next = visits.find((v) => v.state === 'planned' && Date.parse(v.startsAt) >= Date.now())
  const agenda = visits.filter((v) => new Date(v.startsAt).toDateString() === today || v === next)
  function update() {
    setError('')
    setPeople(undefined)
    setVisits([])
    setRetry((n) => n + 1)
  }
  return (
    <div className="stack">
      <Button variant="secondary" onClick={() => showWaiting(!waiting)}>{waiting ? 'Fechar espera' : 'Lista de espera'}</Button>
      {waiting && <Waiting client={client} open={open} />}
      <div className="row between">
        <div>
          <span className="eyebrow">
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <h1>Agenda e pacientes</h1>
        </div>
        <div className="row">
          <Button
            variant="secondary"
            onClick={() => {
              setIssue('')
              setDialog('Aceitar convite')
            }}
          >
            Aceitar convite
          </Button>
          <Button
            onClick={() => {
              setIssue('')
              setDialog('Cadastrar paciente')
            }}
          >
            Cadastrar paciente
          </Button>
        </div>
      </div>
      {error ? (
        <Notice state="error" onRetry={update}>
          {error}
        </Notice>
      ) : !people ? (
        <Notice state="loading" />
      ) : (
        <div className="columns">
          <section className="panel stack">
            <div className="row between">
              <h2>Hoje e próxima sessão</h2>
              <Button variant="secondary" onClick={update}>
                Atualizar
              </Button>
            </div>
            <span className="muted">Horário local · {Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
            {!agenda.length && (
              <Notice state="empty">
                Sem sessões hoje ou agendadas para depois. Escolha um paciente para marcar um horário.
              </Notice>
            )}
            {agenda.map((item) => {
              const child = names.get(item.childId)
              return (
                child && (
                  <article key={item.id} className="entry stack">
                    <div className="row between">
                      <strong>
                        {new Date(item.startsAt).toLocaleString('pt-BR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </strong>
                      <span className="tag">
                        {item.state === 'finished'
                          ? 'Concluída'
                          : item.state === 'started'
                            ? 'Em andamento'
                            : item.confirmed
                              ? 'Confirmada'
                              : 'Aguardando confirmação'}
                      </span>
                    </div>
                    <div className="row between">
                      <h3>{child.name}</h3>
                      <Button variant="secondary" onClick={() => open(child)}>
                        Abrir agenda
                      </Button>
                    </div>
                  </article>
                )
              )
            })}
          </section>
          <section className="panel stack">
            <h2>Pacientes</h2>
            <Field label="Buscar por nome">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setLimit(20)
                }}
              />
            </Field>
            <Field label="Próximo atendimento">
              <select value={withoutVisit ? 'none' : 'all'} onChange={e => {
                filterVisits(e.target.value === 'none')
                setLimit(20)
              }}>
                <option value="all">Todos os pacientes</option>
                <option value="none">Sem próxima sessão agendada</option>
              </select>
            </Field>
            {filtered && filtered.length > 0 && <small aria-live="polite">
              Exibindo {Math.min(limit, filtered.length)} de {filtered.length} · {people.length} no total
            </small>}
            {!filtered?.length && (
              <Notice state="empty">
                {search || withoutVisit
                  ? 'Nenhum resultado para a busca.'
                  : 'Cadastre o primeiro paciente ou aceite um convite da família.'}
              </Notice>
            )}
            {filtered?.slice(0, limit).map(({ child }) => (
              <button className="patient" key={child.id} onClick={() => open(child)}>
                {child.name}
                <span aria-hidden="true">→</span>
              </button>
            ))}
            {filtered && filtered.length > limit && (
              <Button variant="secondary" onClick={() => setLimit(limit + 20)}>
                Mostrar mais
              </Button>
            )}
          </section>
        </div>
      )}
      <Dialog
        open={!!dialog}
        title={dialog ?? ''}
        onClose={() => {
          if (!saving) setDialog(undefined)
        }}
      >
        {dialog && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              void submit(new FormData(e.currentTarget))
            }}
          >
            <Field label={dialog === 'Aceitar convite' ? 'Código pessoal' : 'Nome do paciente'}>
              <input
                name="value"
                required
                maxLength={dialog === 'Aceitar convite' ? 43 : 120}
                minLength={dialog === 'Aceitar convite' ? 43 : 1}
              />
            </Field>
            <label>
              <input type="checkbox" required /> Confirmo que tenho autorização para acompanhar esta criança.
              O vínculo não transfere atendimentos de outros profissionais.
            </label>
            {!!issue && <Notice state="error">{issue}</Notice>}
            <Button type="submit" busy={saving}>
              Confirmar vínculo
            </Button>
          </form>
        )}
      </Dialog>
    </div>
  )
}
