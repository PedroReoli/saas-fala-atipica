import { Bulletins } from './Bulletins'
import { AccountRecord } from './AccountRecord'
import { useState } from 'react'
import { Dialog, Button, Notice } from './index'
import type { transport } from './http'

type Client = ReturnType<typeof transport> & { expiresAt: string }

export function SessionControls({ client }: { client: Client }) {
  const [open, show] = useState(false)
  const [busy, wait] = useState(false)
  const [count, update] = useState<number>()
  const [error, warn] = useState('')
  const [result, tell] = useState('')

  async function refresh(revoke = false) {
    if (busy) return
    show(true)
    wait(true)
    warn('')
    tell('')
    update(undefined)
    try {
      if (revoke) {
        const { revoked } = await client.request<{ revoked: number }>('/privacy/logout-others', 'POST', { confirm: true })
        if (!Number.isSafeInteger(revoked) || revoked < 0) throw Error()
        tell('Sessões encerradas em outros acessos — ' + revoked)
      }
      const { sessions } = await client.request<{ sessions: number }>('/privacy/summary')
      if (!Number.isSafeInteger(sessions) || sessions < 1) throw Error()
      update(sessions)
    } catch {
      warn('Não foi possível confirmar a situação das sessões. Consulte novamente.')
    } finally {
      wait(false)
    }
  }

  return (
    <>
      <Bulletins client={client} />
      <Button variant="secondary" disabled={busy} onClick={() => void refresh()}>Sessões</Button>
      <Dialog open={open} title="Segurança da conta" onClose={() => show(false)}>
        {busy && <Notice state="loading" />}
        {result && <Notice state="success">{result}</Notice>}
        {error && <Notice state="error" onRetry={() => void refresh()}>{error}</Notice>}
        {count !== undefined && (
          <>
            <p>{count === 1 ? 'Só esta sessão está ativa.' : count + ' sessões ativas, incluindo esta.'}</p>
            <p>Este acesso expira em {new Date(client.expiresAt).toLocaleString('pt-BR')}.</p>
            <AccountRecord client={client} />
            {count > 1 && (
              <>
                <p>Se você não reconhecer outro acesso, encerre as demais sessões e avise a administração. Dados offline podem permanecer nos aparelhos.</p>
                <Button variant="danger" onClick={() => void refresh(true)}>Encerrar outras sessões</Button>
              </>
            )}
          </>
        )}
      </Dialog>
    </>
  )
}
