import { useEffect, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { z } from 'zod'
import { Action, QueryState } from '../ui'
import { COLORS } from '../constants/colors'
import { request, ApiError } from './api'
import type { Session } from './types'

const person = z.strictObject({ id: z.string(), name: z.string() })
const pair = z.strictObject({
  first: person,
  second: person,
  channel: z.uuid().nullable(),
  version: z.int().nonnegative(),
})
type Pair = z.infer<typeof pair>

export function TeamSharing({
  session,
  childId,
  denied,
}: {
  session: Session
  childId: string
  denied: () => void
}) {
  const path = '/children/' + childId + '/team'
  const [items, setItems] = useState<Pair[]>()
  const [selected, setSelected] = useState<Pair>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reload, refresh] = useState(0)
  useEffect(() => {
    let active = true
    void request(path, z.strictObject({ items: z.array(pair).max(10) }), session)
      .then((result) => {
        if (active) {
          setItems(result.items)
          setFailed(false)
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [path, session, reload])
  async function confirm(row: Pair) {
    setBusy(true)
    try {
      const updated = await request(path, pair, session, 'POST', {
        first: row.first.id,
        second: row.second.id,
        channel: row.channel,
        version: row.version,
        ...(!row.channel && { termsVersion: '1' }),
      })
      setItems((current) => current?.map((item) => (item === row ? updated : item)))
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) denied()
      else setFailed(true)
    } finally {
      setSelected(undefined)
      setBusy(false)
    }
  }
  if (failed)
    return (
      <View style={styles.panel}>
        <QueryState state="error" message="Não foi possível confirmar as permissões." />
        <Action label="Reconsultar permissões" onPress={() => refresh(reload + 1)} />
      </View>
    )
  if (!items) return <Text>Consultando permissões…</Text>
  if (!items.length) return null
  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.heading}>
        Conversas da equipe
      </Text>
      <Text style={styles.body}>
        Escolha quem pode conversar sobre o acompanhamento desta criança. Só a dupla lê as mensagens. Você
        pode encerrar o acesso a qualquer momento. O histórico fica guardado e não reaparece em uma nova
        autorização.
      </Text>
      {items.map((row) => (
        <View key={JSON.stringify([row.first.id, row.second.id])} style={styles.pair}>
          <Text style={styles.body}>
            {row.first.name} e {row.second.name} · {row.channel ? 'Autorizada' : 'Desativada'}
          </Text>
          {selected === row ? (
            <>
              <Text style={styles.body}>
                {row.channel
                  ? 'Encerrar a conversa desta dupla?'
                  : 'Termo 1 · Autorizo esta dupla a trocar mensagens para coordenar o cuidado desta criança. Só os dois profissionais leem a conversa pelo aplicativo. Posso encerrar o acesso a qualquer momento. O encerramento não apaga o histórico armazenado.'}
              </Text>
              <Action
                label={row.channel ? 'Confirmar encerramento' : 'Confirmar autorização'}
                busy={busy}
                onPress={() => confirm(row)}
              />
              <Action
                label="Cancelar"
                variant="secondary"
                disabled={busy}
                onPress={() => setSelected(undefined)}
              />
            </>
          ) : (
            <Action
              label={row.channel ? 'Encerrar conversa' : 'Autorizar conversa'}
              variant="secondary"
              disabled={busy}
              onPress={() => setSelected(row)}
            />
          )}
        </View>
      ))}
    </View>
  )
}
const styles = StyleSheet.create({
  panel: { padding: 16, borderRadius: 12, gap: 12, backgroundColor: COLORS.TEXT_WHITE },
  pair: { gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#dbe6ef' },
  heading: { fontSize: 19, fontWeight: '700', color: COLORS.BACKGROUND_BLUE },
  body: { fontSize: 16, lineHeight: 24, color: COLORS.TEXT_BLACK },
})
