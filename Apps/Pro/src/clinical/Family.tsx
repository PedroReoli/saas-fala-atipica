import { useEffect, useState, useRef } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { childSchema, message, type Child, type Client } from './client'

const schema = z.object({
  id: z.string(),
  senderId: z.string(),
  recipientId: z.string(),
  text: z.string(),
  requestId: z.uuid(),
  createdAt: z.iso.datetime(),
})
type Props = { client: Client; child: Child; back: () => void; dirty: (value: boolean) => void }
export function Family({ client, child, back, dirty }: Props) {
  const [people, setPeople] = useState<Child[]>([])
  const [messages, setMessages] = useState<z.infer<typeof schema>[]>([])
  const [error, setError] = useState('')
  const [code, setCode] = useState('')
  const [draft, setDraft] = useState('')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const pending = useRef<{ text: string; requestId: string; recipientId: string } | undefined>(undefined)
  const prefix = '/children/' + child.id
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([client.list(prefix + '/contacts'), client.list(prefix + '/messages')])
      .then(([contacts, list]) => {
        if (!active) return
        const linked = childSchema.array().parse(contacts)
        const items = schema.array().parse(list)
        setPeople(linked)
        setMessages(items)
        setTo((prev) => (linked.some((c) => c.id === prev) ? prev : ''))
      })
      .catch((e) => {
        if (active) {
          setPeople([])
          setMessages([])
          setError(message(e))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [client, prefix, reload])
  async function act(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  async function invite(email: string) {
    setCode('')
    const response = await client.request(prefix + '/invitations', 'POST', { role: 'tutor', email })
    setCode(z.object({ code: z.string().length(43) }).parse(response).code)
  }
  async function send() {
    const text = draft.trim()
    if (!pending.current || pending.current.text !== text || pending.current.recipientId !== to)
      pending.current = { text, recipientId: to, requestId: crypto.randomUUID() }
    const receipt = schema.parse(await client.request(prefix + '/messages', 'POST', pending.current))
    if (
      receipt.senderId !== client.user.id ||
      receipt.requestId !== pending.current.requestId ||
      receipt.recipientId !== to ||
      receipt.text !== text
    )
      throw Error()
    setMessages((old) => [receipt, ...old.filter((m) => m.id !== receipt.id)])
    setDraft('')
    dirty(false)
    pending.current = undefined
  }
  async function unlink() {
    const warning = 'Se você for o último profissional com licença ativa, a família e a criança também perderão o acesso ao perfil.'
    if (!confirm('Encerrar seu vínculo com ' + child.name + '? Você perderá o acesso ao histórico. ' + warning))
      return
    z.object({ revoked: z.literal(true) }).parse(
      await client.request(prefix + '/links/' + client.user.id, 'DELETE'),
    )
    back()
  }
  return (
    <div className="stack">
      {error && (
        <Notice state="error" onRetry={() => setReload(reload + 1)}>
          {error}
        </Notice>
      )}
      <div className="columns">
        <section className="panel stack">
          <h2>Comunicação</h2>
          {loading ? (
            <Notice state="loading" />
          ) : !people.length ? (
            <Notice state="empty">Convide um responsável para conversar.</Notice>
          ) : (
            <>
              <Field label="Responsável">
                <select value={to} disabled={busy || !!draft} onChange={(e) => setTo(e.target.value)}>
                  <option value="">Escolha o destinatário</option>
                  {people.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              {to && (
                <>
                  <Field label="Mensagem">
                    <textarea
                      disabled={busy}
                      value={draft}
                      maxLength={2000}
                      onChange={(e) => {
                        setDraft(e.target.value)
                        dirty(!!e.target.value)
                      }}
                    />
                  </Field>
                  <Button busy={busy} disabled={!draft.trim()} onClick={() => act(send)}>
                    Enviar mensagem
                  </Button>
                  {messages
                    .filter((m) => [m.senderId, m.recipientId].includes(to))
                    .map((m) => (
                      <div key={m.id} className="entry">
                        <strong>{m.senderId === to ? 'Responsável' : 'Você'}</strong> ·{' '}
                        {new Date(m.createdAt).toLocaleString('pt-BR')}
                        <p>{m.text}</p>
                      </div>
                    ))}
                </>
              )}
            </>
          )}
          {!loading && !to && draft && (
            <>
              <p role="status">O destinatário saiu da lista. Descarte o rascunho para iniciar outra conversa.</p>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => {
                  setDraft('')
                  pending.current = undefined
                  dirty(false)
                }}
              >
                Descartar rascunho
              </Button>
            </>
          )}
          <Button variant="secondary" disabled={busy} onClick={() => setReload(reload + 1)}>
            Atualizar conversa
          </Button>
        </section>
        <section className="panel stack">
          <h2>Vínculos</h2>
          <p>
            Convide uma conta de responsável para acompanhar {child.name}. O código é pessoal e expira em 24
            horas.
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const email = String(new FormData(e.currentTarget).get('email'))
              void act(() => invite(email))
            }}
          >
            <Field label="E-mail do responsável">
              <input type="email" required name="email" onChange={() => setCode('')} />
            </Field>
            <Button type="submit" busy={busy}>
              Gerar convite
            </Button>
          </form>
          {code && (
            <Notice state="success">
              Entregue o código em canal privado. <code>{code}</code>
            </Notice>
          )}
          <Button disabled={busy || !!draft} variant="danger" onClick={() => act(unlink)}>
            Encerrar meu vínculo
          </Button>
        </section>
      </div>
    </div>
  )
}
