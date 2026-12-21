import { useState } from 'react'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { request, ApiError } from './api'
import type { Session } from './types'
import { Field, Action } from '../ui'

const status = z.strictObject({ enabled: z.boolean() })
export function SettingsPin({ session, childId }: { session: Session; childId: string }) {
  const [enabled, set] = useState<boolean>()
  const [pin, enter] = useState('')
  const [repeat, confirm] = useState('')
  const [busy, wait] = useState(false)
  const [message, notify] = useState('')
  const [remove, ask] = useState(false)
  function clear() {
    enter('')
    confirm('')
    ask(false)
  }
  async function submit(value?: string | null) {
    wait(true)
    notify('')
    clear()
    try {
      const result = await request(
        '/children/' + encodeURIComponent(childId) + '/settings-pin',
        status,
        session,
        value === undefined ? 'GET' : 'POST',
        value === undefined ? undefined : { pin: value },
      )
      set(result.enabled)
      if (value !== undefined) notify(result.enabled ? 'PIN atualizado.' : 'PIN removido.')
    } catch (e) {
      set(undefined)
      notify(
        e instanceof ApiError && e.status === 429
          ? 'Aguarde um minuto antes de repetir.'
          : 'Não foi possível confirmar a proteção. Consulte novamente.',
      )
    } finally {
      wait(false)
    }
  }
  return (
    <View style={{ gap: 12 }}>
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      {enabled === undefined ? (
        <Action variant="secondary" label="PIN dos ajustes do Kids" busy={busy} onPress={() => submit()} />
      ) : (
        <>
          <Text style={{ fontSize: 20, fontWeight: '700', color: '#054776' }}>
            {enabled ? 'PIN ativo' : 'Ajustes sem PIN'}
          </Text>
          <Text>
            O PIN protege os ajustes na próxima abertura da área do responsável no Kids. Outros responsáveis
            vinculados também podem trocá-lo. Não use datas ou a senha da conta.
          </Text>
          {remove ? (
            <>
              <Text>Deixar os ajustes acessíveis sem PIN?</Text>
              <Action label="Confirmar remoção" busy={busy} onPress={() => submit(null)} />
              <Action label="Cancelar" variant="secondary" onPress={() => ask(false)} />
            </>
          ) : (
            <>
              <Field
                label="Novo PIN de seis números"
                secureTextEntry
                autoComplete="off"
                keyboardType="number-pad"
                maxLength={6}
                editable={!busy}
                value={pin}
                onChangeText={enter}
              />
              <Field
                label="Repita o PIN"
                secureTextEntry
                autoComplete="off"
                keyboardType="number-pad"
                maxLength={6}
                editable={!busy}
                value={repeat}
                onChangeText={confirm}
              />
              {repeat.length === 6 && repeat !== pin && <Text>Os números precisam ser iguais.</Text>}
              <Action
                label="Salvar PIN"
                busy={busy}
                disabled={!/^[0-9]{6}$/.test(pin) || pin !== repeat}
                onPress={() => submit(pin)}
              />
              {enabled && (
                <Action
                  label="Remover PIN"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => {
                    clear()
                    ask(true)
                  }}
                />
              )}
              <Action
                label="Fechar ajustes do PIN"
                variant="secondary"
                disabled={busy}
                onPress={() => {
                  clear()
                  notify('')
                  set(undefined)
                }}
              />
            </>
          )}
        </>
      )}
    </View>
  )
}
