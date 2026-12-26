import { TeamRecords } from './TeamRecords'
import { useEffect, useState, useRef } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { childSchema, message, type Child, type Client } from './client'

const refreshIntervalMs = 30000
const channelSchema = z.strictObject({
  channel: z.uuid(),
  first: childSchema,
  second: childSchema,
  version: z.int().positive(),
})
const page = z.strictObject({
  items: z
    .array(
      z.strictObject({
        seq: z.int().positive(),
        sender: z.string(),
        content: z.string(),
        sentAt: z.iso.datetime(),
      }),
    )
    .max(30),
})
type Channel = z.infer<typeof channelSchema>
type Props = { client: Client; child: Child; dirty: (value: boolean) => void }

export function Team({ client, child, dirty }: Props) {
  const path = '/children/' + child.id + '/team'
  const [channels, setChannels] = useState<Channel[]>()
  const [records, openRecords] = useState(false)
  const [selected, select] = useState<Channel>()
  const [error, setError] = useState('')
  const [reload, refresh] = useState(0)
  useEffect(() => {
    let active = true
    void client
      .request(path)
      .then((result) => {
        const list = z.strictObject({ items: z.array(channelSchema).max(4) }).parse(result)
        if (active) setChannels(list.items)
      })
      .catch((e) => {
        if (active) setError(message(e))
      })
    return () => {
      active = false
    }
  }, [client, path, reload])
  function reset() {
    dirty(false)
    openRecords(false)
    select(undefined)
    setChannels(undefined)
    setError('')
    refresh((n) => n + 1)
  }
  const peer = (row: Channel) => (row.first.id === client.user.id ? row.second : row.first)
  return (
    <section className="panel stack">
      <h2>Conversas da equipe</h2>
      {selected && records ? (
        <TeamRecords path={path + '/' + selected.channel + '/records'}
          peer={peer(selected)} client={client} dirty={dirty} close={reset} />
      ) : selected ? (
        <Conversation
          path={path + '/' + selected.channel + '/messages'}
          peer={peer(selected)}
          client={client}
          dirty={dirty}
          close={reset}
        />
      ) : (
        <>
          <p>
            O responsável escolhe as duplas em Vínculos no Tutors. Apenas os dois profissionais autorizados
            leem a conversa.
          </p>
          {error ? (
            <Notice state="error" onRetry={reset}>
              {error}
            </Notice>
          ) : !channels ? (
            <Notice state="loading" />
          ) : (
            <>
              {!channels.length && (
                <Notice state="empty">Nenhuma conversa autorizada para este acompanhamento.</Notice>
              )}
              {channels.map((row) => (
                <div key={row.channel} className="practice-card row">
                <Button onClick={() => select(row)}>
                  Conversar com {peer(row).name}
                </Button>
                <Button variant="secondary" onClick={() => { openRecords(true); select(row) }}>
                  Plano, atas e atividades com {peer(row).name}
                </Button>
                </div>
              ))}
              <Button variant="secondary" onClick={reset}>
                Atualizar equipe
              </Button>
            </>
          )}
        </>
      )}
    </section>
  )
}

function Conversation({
  client,
  peer,
  path,
  close,
  dirty,
}: Omit<Props, 'child'> & { peer: Child; path: string; close: () => void }) {
  const [items, setItems] = useState<z.infer<typeof page>['items']>()
  const [before, older] = useState<number>()
  const [draft, edit] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, refresh] = useState(0)
  const pending = useRef<{ requestId: string; content: string } | null>(null)
  useEffect(() => {
    let generation = 0
    let timer: number | undefined
    const read = async () => {
      window.clearTimeout(timer)
      const current = ++generation
      if (document.hidden) {
        setItems(undefined)
        return
      }
      try {
        const result = page.parse(await client.request(path + (before ? '?before=' + before : '')))
        if (generation === current) {
          timer = window.setTimeout(read, refreshIntervalMs)
          setItems(result.items)
          setError('')
        }
      } catch (e) {
        if (generation === current) {
          setItems(undefined)
          setError(message(e))
        }
      }
    }
    void read()
    function visibility() {
      void read()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      generation++
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [path, client, before, reload])
  function update(cursor?: number) {
    setItems(undefined)
    older(cursor)
    refresh((n) => n + 1)
  }
  async function send() {
    if (busy || !draft.trim()) return
    setBusy(true)
    try {
      if (pending.current?.content !== draft.trim())
        pending.current = { content: draft.trim(), requestId: crypto.randomUUID() }
      const receipt = await client.request(path, 'POST', pending.current)
      z.strictObject({ requestId: z.literal(pending.current.requestId) }).parse(receipt)
      pending.current = null
      edit('')
      dirty(false)
      update()
    } catch (e) {
      setItems(undefined)
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="row between">
        <h3>{peer.name}</h3>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            if (!draft || window.confirm('Descartar a mensagem não enviada?')) close()
          }}
        >
          Voltar à equipe
        </Button>
      </div>
      {error ? (
        <Notice state="error" onRetry={() => update()}>
          {error}
        </Notice>
      ) : !items ? (
        <Notice state="loading" />
      ) : (
        <>
          {items.length === 30 && (
            <Button variant="secondary" disabled={busy} onClick={() => update(items.at(-1)?.seq)}>
              Mensagens anteriores
            </Button>
          )}
          {!items.length && <Notice state="empty">Nenhuma mensagem nesta página.</Notice>}
          {items
            .slice()
            .reverse()
            .map((m) => (
              <article className="panel" key={m.seq}>
                <strong>{m.sender === client.user.id ? 'Você' : peer.name}</strong> ·{' '}
                {new Date(m.sentAt).toLocaleString('pt-BR')}
                <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.content}</p>
              </article>
            ))}
          <Button disabled={busy} variant="secondary" onClick={() => update()}>
            Ver mais recentes
          </Button>
        </>
      )}
      <Field label="Mensagem para o profissional">
        <textarea
          value={draft}
          rows={4}
          maxLength={1000}
          disabled={busy}
          onChange={(e) => {
            edit(e.target.value)
            dirty(Boolean(e.target.value))
          }}
          placeholder="Compartilhe apenas o necessário para o cuidado."
        />
      </Field>
      <Button busy={busy} disabled={!items || !draft.trim()} onClick={() => void send()}>
        Enviar para {peer.name}
      </Button>
    </>
  )
}
