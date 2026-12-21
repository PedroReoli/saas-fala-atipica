import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Notice } from '../../../shared/web'
import { childSchema, message, type Child, type Client } from './client'
const date = z.iso.datetime()
const summary = z.strictObject({
  since: date,
  previous: date.nullable(),
  games: z.int(),
  activities: z.int(),
  correct: z.int(),
  messages: z.int(),
  absences: z.int(),
  waiting: z.boolean(),
  events: z.array(z.strictObject({ at: date, label: z.string() })).max(30),
})
const wait = z.strictObject({ items: z.array(childSchema.extend({ since: date })).max(30) })
const local = (at: string) => new Date(at).toLocaleString('pt-BR')
function usePage<T>(client: Client, path: string, schema: z.ZodType<T>) {
  const [offset, move] = useState(0)
  const [reload, refresh] = useState(0)
  const [data, set] = useState<T>()
  const [error, fail] = useState('')
  function load(next = offset) {
    move(next)
    refresh((r) => r + 1)
    set(undefined)
    fail('')
  }
  useEffect(() => {
    let active = true
    client
      .request(path + '?offset=' + offset)
      .then((raw) => {
        const result = schema.parse(raw)
        if (active) set(result)
      })
      .catch((e) => {
        if (active) fail(message(e))
      })
    return () => {
      active = false
    }
  }, [client, path, offset, reload, schema])
  function navigation(count: number) {
    return (
      <div className="row">
        {offset > 0 && (
          <Button variant="secondary" onClick={() => load(offset - 30)}>
            Página anterior
          </Button>
        )}
        {count === 30 && (
          <Button variant="secondary" onClick={() => load(offset + 30)}>
            Próxima página
          </Button>
        )}
        <Button variant="secondary" onClick={() => load(0)}>
          Recarregar lista
        </Button>
      </div>
    )
  }
  return {
    data,
    load,
    navigation,
    feedback: error ? (
      <Notice state="error" onRetry={() => load()}>
        {error}
      </Notice>
    ) : !data ? (
      <Notice state="loading" />
    ) : null,
  }
}
export function Followup({ client, child }: { client: Client; child: Child }) {
  const path = '/children/' + child.id + '/followup'
  const { data, load, navigation, feedback } = usePage(client, path, summary)
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  async function change(waiting: boolean) {
    lock(true)
    fail('')
    try {
      z.strictObject({ waiting: z.literal(waiting) }).parse(
        await client.request(path + '/waiting', 'POST', { waiting }),
      )
      load()
    } catch (e) {
      fail(message(e))
    } finally {
      lock(false)
    }
  }
  return (
    <section className="panel stack">
      <h2>Antes da consulta</h2>
      {feedback}
      {data && (
        <>
          <p>
            Desde {local(data.since)} ·{' '}
            {data.previous
              ? 'fim previsto do último atendimento concluído'
              : 'últimos 30 dias sem consulta concluída anterior'}
          </p>
          <div className="row">
            <strong>{data.games} rodadas de jogos</strong>
            <strong>
              {data.activities} respostas na oficina · {data.correct} acertos
            </strong>
            <strong>{data.messages} mensagens recebidas</strong>
            <strong>{data.absences} faltas</strong>
          </div>
          <p>
            Contagem dos registros sincronizados. Consulte Atividades, Oficina e Família para revisar cada
            fonte.
          </p>
          <Button busy={busy} variant="secondary" onClick={() => void change(!data.waiting)}>
            {data.waiting ? 'Retirar da lista de espera' : 'Adicionar à lista de espera'}
          </Button>
          {error && <Notice state="error">{error}</Notice>}
          <h2>Linha do tempo</h2>
          {!data.events.length && <Notice state="empty">Nenhum registro nesta página.</Notice>}
          {data.events.map((event, i) => (
            <article className="entry" key={i}>
              <time dateTime={event.at}>{local(event.at)}</time> · {event.label}
            </article>
          ))}
          {navigation(data.events.length)}
        </>
      )}
    </section>
  )
}
export function Waiting({ client, open }: { client: Client; open: (child: Child) => void }) {
  const { data, navigation, feedback } = usePage(client, '/waiting', wait)
  return (
    <section className="panel stack">
      <h2>Minha lista de espera</h2>
      <p>
        Para incluir ou retirar alguém, abra Histórico no prontuário. Agendar não remove a pessoa da fila.
      </p>
      {feedback}
      {data && (
        <>
          {!data.items.length && <Notice state="empty">Sem pacientes nesta página.</Notice>}
          {data.items.map((row) => (
            <Button key={row.id} variant="secondary" onClick={() => open({ id: row.id, name: row.name })}>
              {row.name} · desde {local(row.since)}
            </Button>
          ))}
          {navigation(data.items.length)}
        </>
      )}
    </section>
  )
}
