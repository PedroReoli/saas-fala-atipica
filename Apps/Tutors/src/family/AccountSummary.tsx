import { useState } from 'react'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { Action, QueryState } from '../ui'
import { request } from './api'
import type { Session } from './types'

const summary = z.strictObject({
  name: z.string(), email: z.email(), sessions: z.int(), pending: z.int(), lastLogin: z.iso.datetime().nullable(),
})

export function AccountSummary({ session }: { session: Session }) {
  const [data, show] = useState<z.infer<typeof summary>>()
  const [busy, lock] = useState(false)
  const [confirm, ask] = useState(false)
  const [error, warn] = useState('')
  async function load(revoke = false) {
    if (busy) return
    lock(true)
    warn('')
    ask(false)
    try {
      if (revoke) await request('/privacy/logout-others', z.strictObject({ revoked: z.int() }), session, 'POST', { confirm: true })
      show(await request('/privacy/summary', summary, session))
    } catch {
      show(undefined)
      warn('Atualize o resumo para conferir a situação das sessões.')
    } finally { lock(false) }
  }
  return <View style={{ gap: 10 }}>
    <Action variant="secondary" label="Conferir minha conta e sessões" busy={busy} onPress={() => load()} />
    {!!error && <QueryState state="error" message={error} />}
    {data && <>
      <Text selectable>{data.name} · {data.email}</Text>
      <Text>Sessões ativas no servidor · {data.sessions}</Text>
      <Text>Pedidos pendentes · {data.pending}</Text>
      {data.lastLogin && <Text>Última entrada · {new Date(data.lastLogin).toLocaleString('pt-BR')}</Text>}
      {data.sessions > 1 && (confirm ? <>
        <Text>Encerrar todos os outros acessos a esta conta? O conteúdo salvo offline continuará nos aparelhos.</Text>
        <Action label="Confirmar encerramento" onPress={() => load(true)} busy={busy} />
        <Action label="Manter sessões" onPress={() => ask(false)} variant="secondary" />
      </> : <Action label="Sair de outras sessões" disabled={busy} variant="secondary" onPress={() => ask(true)} />)}
      <Action label="Ocultar meus dados" variant="secondary" onPress={() => { show(undefined); ask(false) }} />
    </>}
  </View>
}
