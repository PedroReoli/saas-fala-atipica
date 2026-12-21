import { useState } from 'react'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { Action, QueryState } from '../ui'
import { request } from './api'
import type { Session } from './types'

const list = z.strictObject({
  items: z
    .array(
      z.strictObject({
        id: z.uuid(),
        child: z.string(),
        first: z.string(),
        second: z.string(),
        version: z.string().nullable(),
        notice: z.string().nullable(),
        opened: z.string(),
        closed: z.string().nullable(),
      }),
    )
    .max(20),
})
export function Permissions({ session }: { session: Session }) {
  const [rows, show] = useState<z.infer<typeof list>['items']>()
  const [offset, move] = useState(0)
  const [confirm, select] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState(false)
  async function load(skip: number, id?: string) {
    setBusy(true)
    fail(false)
    select('')
    try {
      if (id)
        await request('/permissions/' + id, z.strictObject({ closed: z.literal(true) }), session, 'DELETE')
      show((await request('/permissions?offset=' + skip, list, session)).items)
      move(skip)
    } catch {
      fail(true)
      show(undefined)
    } finally {
      setBusy(false)
    }
  }
  return (
    <View style={{ gap: 10 }}>
      <Action
        label="Minhas autorizações de conversa"
        variant="secondary"
        busy={busy}
        onPress={() => load(0)}
      />
      {error && (
        <QueryState state="error" message="Não foi possível conferir as autorizações. Atualize a lista." />
      )}
      {rows?.length === 0 && <Text>Nenhuma autorização nesta página.</Text>}
      {rows?.map((row) => (
        <View key={row.id} style={{ gap: 8, backgroundColor: 'white', padding: 12, borderRadius: 12 }}>
          <Text style={{ fontWeight: 'bold' }}>
            {row.child} · {row.first} e {row.second}
          </Text>
          <Text>
            {new Date(row.opened).toLocaleString('pt-BR')} · {row.closed ? 'Encerrada' : 'Concedida'}
          </Text>
          <Text>
            {row.notice ? 'Termo ' + row.version + ' · ' + row.notice : 'Versão do termo não registrada.'}
          </Text>
          {!row.closed &&
            (confirm === row.id ? (
              <>
                <Action label="Confirmar revogação" busy={busy} onPress={() => load(0, row.id)} />
                <Action label="Cancelar" variant="secondary" onPress={() => select('')} />
              </>
            ) : (
              <Action
                label="Revogar autorização"
                disabled={busy}
                variant="secondary"
                onPress={() => select(row.id)}
              />
            ))}
        </View>
      ))}
      {offset > 0 && (
        <Action label="Autorizações anteriores" disabled={busy} onPress={() => load(offset - 20)} />
      )}
      {rows?.length === 20 && (
        <Action label="Mais autorizações" disabled={busy} onPress={() => load(offset + 20)} />
      )}
    </View>
  )
}
