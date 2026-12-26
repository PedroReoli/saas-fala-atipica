import './practice.css'
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { ApiError, appointmentSchema, message, type Appointment, type Child, type Client } from './client'
import { Followup } from './Followup'
import { Agenda } from './Agenda'

import { Comparison } from './Comparison'
import { activityNames } from './careModel'

const Notes = lazy(() => import('./Notes').then(module => ({ default: module.Notes })))
const Reports = lazy(() => import('./Reports').then(module => ({ default: module.Reports })))
const Family = lazy(() => import('./Family').then(module => ({ default: module.Family })))
const Workshop = lazy(() => import('./Workshop').then(module => ({ default: module.Workshop })))
const Team = lazy(() => import('./Team').then(module => ({ default: module.Team })))
const CarePlan = lazy(() => import('./CarePlan').then(module => ({ default: module.CarePlan })))

class TabBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return (
      <Notice state="error" onRetry={() => window.location.reload()}>
        Não foi possível abrir a seção. Confira a conexão. Recarregar a página exige novo login.
      </Notice>
    )
    return this.props.children
  }
}

const tabs = ['Agenda', 'Notas', 'Relatórios', 'Atividades', 'Plano', 'Família', 'Equipe', 'Oficina', 'Histórico'] as const
type Tab = (typeof tabs)[number]
type Props = {
  child: Child
  client: Client
  dirty: (value: boolean) => void
  guard: () => boolean
  back: () => void
}
export function Patient({ child, client, dirty, guard, back }: Props) {
  const [tab, setTab] = useState<Tab>('Agenda')
  const [appointments, setAppointments] = useState<Appointment[]>()
  const [id, setId] = useState('')
  const [error, setError] = useState('')
  const ticket = useRef(0)
  const refresh = useCallback(
    async (preserve = false) => {
      const current = ++ticket.current
      setError('')
      try {
        const list = appointmentSchema
          .array()
          .parse(await client.list('/children/' + child.id + '/appointments'))
        if (list.some((a) => a.childId !== child.id || a.proId !== client.user.id)) throw Error()
        if (current === ticket.current) setAppointments(list)
      } catch (e) {
        if (
          current === ticket.current &&
          (!preserve || (e instanceof ApiError && [401, 403, 404].includes(e.status)))
        ) {
          setError(message(e))
          setAppointments(undefined)
        }
        if (preserve) throw e
      }
    },
    [child.id, client],
  )
  const invalidate = useCallback(() => {
    ticket.current++
  }, [])
  useEffect(() => {
    void refresh()
    return invalidate
  }, [refresh, invalidate])
  const eligible =
    appointments
      ?.filter((a) => a.state === 'finished' || (tab === 'Notas' && a.state === 'started'))
      .reverse() ?? []
  const appointment = eligible.find((a) => a.id === id) ?? eligible[0]
  function select(item: Appointment, next: 'Notas' | 'Relatórios') {
    setId(item.id)
    setTab(next)
  }
  return (
    <div className="stack">
      <div className="row between">
        <div>
          <span className="eyebrow">Paciente</span>
          <h1>{child.name}</h1>
        </div>
        <Button variant="secondary" onClick={back}>
          Todos os pacientes
        </Button>
      </div>
      <nav className="practice-nav" aria-label="Prontuário">
        {tabs.map((label) => (
          <Button
            key={label}
            variant={label === tab ? 'primary' : 'secondary'}
            aria-current={label === tab ? 'page' : undefined}
            onClick={() => {
              if (label !== tab && guard()) setTab(label)
            }}
          >
            {label}
          </Button>
        ))}
      </nav>
      <TabBoundary key={tab}>
      <Suspense fallback={<Notice state="loading">Abrindo {tab}…</Notice>}>
      {error ? (
        <Notice state="error" onRetry={() => void refresh()}>
          {error}
        </Notice>
      ) : !appointments ? (
        <Notice state="loading" />
      ) : tab === 'Agenda' ? (
        <Agenda {...{ client, child, appointments, refresh: () => refresh(true), select }} />
      ) : tab === 'Plano' ? (
        <CarePlan key={child.id} {...{ child, client, dirty, guard }} />
      ) : tab === 'Histórico' ? (
        <Followup key={child.id} {...{child,client}} />
      ) : tab === 'Oficina' ? (
        <Workshop key={child.id} {...{child,client,dirty}} />
      ) : tab === 'Equipe' ? (
        <Team key={child.id} {...{ child, client, dirty }} />
      ) : tab === 'Família' ? (
        <Family {...{ child, client, back, dirty }} />
      ) : tab === 'Atividades' ? (
        <Activity {...{ child, client }} />
      ) : !appointment ? (
        <Notice state="empty">
          {tab === 'Notas'
            ? 'Inicie o atendimento pela agenda para registrar uma nota.'
            : 'Conclua um atendimento para elaborar o primeiro relatório.'}
        </Notice>
      ) : (
        <>
          <Field label="Atendimento">
            <select
              value={appointment.id}
              onChange={(e) => {
                if (guard()) setId(e.target.value)
              }}
            >
              {eligible.map((a) => (
                <option key={a.id} value={a.id}>
                  {new Date(a.startsAt).toLocaleString('pt-BR')} ·{' '}
                  {a.state === 'started' ? 'Em andamento' : 'Concluído'}
                </option>
              ))}
            </select>
          </Field>
          {tab === 'Notas' ? (
            <Notes key={appointment.id} {...{ appointment, client, child, dirty }} />
          ) : (
            <Reports key={appointment.id} {...{ appointment, client, child, dirty }} />
          )}
        </>
      )}
      </Suspense>
      </TabBoundary>
    </div>
  )
}
const history = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      game: z.string(),
      playedAt: z.iso.datetime(),
      level: z.int(),
      correct: z.int(),
      wrong: z.int(),
    }),
  ),
  total: z.int(),
})
function Activity({ client, child }: Pick<Props, 'client' | 'child'>) {
  const [data, setData] = useState<z.infer<typeof history>>()
  const [error, setError] = useState('')
  const [offset, change] = useState(0)
  useEffect(() => {
    let alive = true
    setData(undefined)
    setError('')
    client
      .request('/children/' + child.id + '/attempts?limit=' + (offset ? 20 : 100) + '&offset=' + offset)
      .then((r) => {
        if (alive) setData(history.parse(r))
      })
      .catch((e) => {
        if (alive) setError(message(e))
      })
    return () => {
      alive = false
    }
  }, [client, child.id, offset])
  if (error) return <Notice state="error">{error}</Notice>
  if (!data) return <Notice state="loading" />
  if (!data.total) return <Notice state="empty">Nenhuma rodada sincronizada.</Notice>
  return (
    <section className="panel stack">
      <h2>Histórico de jogos</h2>
      {!offset && <Comparison {...data} />}
      {data.items.slice(0, 20).map((a) => (
        <article className="entry row between" key={a.id}>
          <strong>
            {activityNames.get(a.game) ?? a.game.replaceAll('-', ' ')} · nível {a.level}
          </strong>
          <span>
            {a.correct} de {a.wrong + a.correct} na primeira tentativa
          </span>
          <time>{new Date(a.playedAt).toLocaleString('pt-BR')}</time>
        </article>
      ))}
      <div className="row">
        <Button variant="secondary" disabled={!offset} onClick={() => change(offset - 20)}>
          Anteriores
        </Button>
        <Button disabled={offset + 20 >= data.total} onClick={() => change(offset + 20)}>
          Próximas
        </Button>
      </div>
    </section>
  )
}
