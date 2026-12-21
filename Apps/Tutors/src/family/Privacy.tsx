import { Permissions } from './Permissions'
import { AccountSummary } from './AccountSummary'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Action, QueryState } from '../ui'
import { privacy, type Ticket } from './api'
import type { Session } from './types'
const labels = {
  access: 'Acesso aos meus dados',
  correct: 'Correção de dados',
  remove: 'Análise de exclusão',
  revoke: 'Revisão de consentimento',
}
const status = { received: 'Recebido', review: 'Em análise', answered: 'Resposta registrada' }
export function Privacy({ session }: { session: Session }) {
  const [rows, setRows] = useState<Ticket[]>()
  const [kind, select] = useState<Ticket['kind']>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function load(value?: Ticket['kind']) {
    setBusy(true)
    setError('')
    select(undefined)
    try {
      setRows(await privacy(session, value))
    } catch {
      setRows(undefined)
      setError('Não foi possível conferir os pedidos. Consulte novamente antes de repetir.')
    } finally {
      setBusy(false)
    }
  }
  if (!rows)
    return (
      <>
        {!!error && <QueryState state="error" message={error} />}
        <Action label="Minha privacidade" busy={busy} variant="secondary" onPress={() => load()} />
      </>
    )
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: 21, color: '#054776', fontWeight: 'bold' }}>
        Minha privacidade
      </Text>
      <Text>
        Esses pedidos tratam da sua conta. Para dados de uma criança, a equipe precisa verificar a
        representação. Abrir um pedido não apaga dados nem muda vínculos.
      </Text>
      <AccountSummary session={session} />
      <Permissions session={session} />
      {kind ? (
        <>
          <Text>Enviar pedido de “{labels[kind]}” para análise?</Text>
          <Action label="Confirmar pedido" busy={busy} onPress={() => load(kind)} />
          <Action label="Cancelar" variant="secondary" onPress={() => select(undefined)} />
        </>
      ) : (
        (Object.keys(labels) as Ticket['kind'][]).map((k) => (
          <Action key={k} label={labels[k]} disabled={busy} variant="secondary" onPress={() => select(k)} />
        ))
      )}
      <Text>Últimos pedidos (até 25)</Text>
      {!rows.length && <Text>Nenhum pedido registrado.</Text>}
      {rows.map((row) => (
        <Text selectable key={row.id}>
          {labels[row.kind]} · {status[row.state]} · {new Date(row.updatedAt).toLocaleDateString('pt-BR')}
          {'\n'}Protocolo {row.id}
        </Text>
      ))}
      <Action label="Consultar pedidos" variant="secondary" busy={busy} onPress={() => load()} />
      <Action
        label="Fechar privacidade"
        variant="secondary"
        disabled={busy}
        onPress={() => {
          select(undefined)
          setRows(undefined)
        }}
      />
    </View>
  )
}
