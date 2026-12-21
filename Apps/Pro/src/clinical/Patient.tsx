import { Followup } from './Followup'
import { Workshop } from './Workshop'
import { Team } from './Team'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { ApiError, appointmentSchema, message, type Appointment, type Child, type Client } from './client'
import { Agenda } from './Agenda'
import { Notes } from './Notes'
import { Reports } from './Reports'
import { Family } from './Family'

import { Comparison } from './Comparison'
import { CarePlan } from './CarePlan'
import { activityNames } from './careModel'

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
      <nav className="row" aria-label="Prontuário">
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
