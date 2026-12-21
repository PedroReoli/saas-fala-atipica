import { useState } from 'react'
import { Button, Notice, Field } from './index'
import type { transport } from './http'

type Client = ReturnType<typeof transport>
const topics = {
  access: 'Acesso',
  correct: 'Correção',
  remove: 'Análise de exclusão',
  revoke: 'Revisão de consentimento',
}
type Topic = keyof typeof topics
type RecordData = {
  generatedAt: string
  name: string
  email: string
  role: string
  logins: string[]
  requests: { id: string; kind: Topic; state: string; updatedAt: string }[]
}

export function AccountRecord({ client }: { client: Client }) {
  const [busy, wait] = useState(false)
  const [topic, select] = useState<Topic>('access')
  const [result, tell] = useState('')
  const [error, warn] = useState('')
  async function execute(download: boolean) {
    if (busy) return
    wait(true)
    warn('')
    tell('')
    try {
      if (!download) {
        const { id } = await client.request<{ id: string }>('/privacy', 'POST', { kind: topic })
        if (typeof id !== 'string' || !id) throw Error()
        tell('Protocolo para acompanhamento · ' + id)
        return
      }
      const data = await client.request<RecordData>('/privacy/record', 'POST', { confirm: true })
      const { generatedAt, name, email, role, logins, requests } = data
      if (
        ![generatedAt, name, email, role].every((value) => typeof value === 'string') ||
        !Array.isArray(logins) ||
        !logins.every((at) => typeof at === 'string') ||
        !Array.isArray(requests) ||
        !requests.every((row) =>
          [row.id, row.kind, row.state, row.updatedAt].every((v) => typeof v === 'string'),
        )
      )
        throw Error()
      const content = {
        generatedAt,
        name,
        email,
        role,
        logins,
        requests: requests.map(({ id, kind, state, updatedAt }) => ({ id, kind, state, updatedAt })),
      }
      const file = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'minha-conta.json'
      try {
        link.click()
      } finally {
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      }
      tell('Download solicitado. Confira a pasta de downloads e proteja o arquivo.')
    } catch {
      warn('Não foi possível confirmar a operação. Consulte novamente a sua conta.')
    } finally {
      wait(false)
    }
  }
  return (
    <details>
      <summary>Meus dados e pedidos de privacidade</summary>
      <div className="stack">
        <p>
          O extrato contém seu cadastro, até dez entradas e dez pedidos recentes. Use um dispositivo privado.
          O arquivo permanece nele após sair.
        </p>
        <Button variant="secondary" disabled={busy} onClick={() => void execute(true)}>
          Baixar meu extrato em JSON
        </Button>
        <Field label="Pedido sobre minha conta">
          <select
            disabled={busy}
            value={topic}
            onChange={(e) => {
              select(e.target.value as Topic)
              tell('')
            }}
          >
            {Object.entries(topics).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <p>A equipe analisará o pedido. Nenhum dado ou vínculo é removido automaticamente.</p>
        <Button disabled={busy} onClick={() => void execute(false)}>
          Registrar pedido
        </Button>
        {result && <Notice state="success">{result}</Notice>}
        {error && <Notice state="error">{error}</Notice>}
      </div>
    </details>
  )
}
