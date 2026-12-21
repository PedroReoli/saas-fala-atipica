import { useEffect, useState, type ReactNode } from 'react'
import { AppState, Text } from 'react-native'
import { Action, Field, QueryState } from '../ui'
import { ApiError, checkSettings, type Session } from '../sync'

export function SettingsGate({
  session,
  close,
  children,
}: {
  session: Session
  close: () => void
  children: ReactNode
}) {
  const [state, set] = useState<'loading' | 'locked' | 'error' | 'open' | 'unprotected'>('loading')
  const [retry, again] = useState(0)
  const [pin, enter] = useState('')
  const [busy, wait] = useState(false)
  const [error, notify] = useState('')
  useEffect(() => {
    let active = true
    set('loading')
    checkSettings(session)
      .then((enabled) => {
        if (active) set(enabled ? 'locked' : 'unprotected')
      })
      .catch(() => {
        if (active) set('error')
      })
    return () => {
      active = false
    }
  }, [session, retry])
  useEffect(() => {
    const listener = AppState.addEventListener('change', (status) => {
      if (status !== 'active') close()
    })
    return () => listener.remove()
  }, [close])
  useEffect(() => {
    if (state !== 'open' && state !== 'unprotected') return
    const timer = setTimeout(() => {
      set('loading')
      again((n) => n + 1)
    }, 120000)
    return () => clearTimeout(timer)
  }, [state])
  async function verify() {
    wait(true)
    notify('')
    enter('')
    try {
      await checkSettings(session, pin)
      set('open')
    } catch (e) {
      notify(
        e instanceof ApiError && e.status === 429
          ? 'Aguarde um minuto antes de repetir.'
          : 'Não foi possível liberar os ajustes. Confira o PIN e a conexão.',
      )
    } finally {
      wait(false)
    }
  }
  if (state === 'loading') return <QueryState state="loading" message="Conferindo acesso aos ajustes…" />
  if (state === 'error')
    return (
      <QueryState
        state="error"
        message="Ajustes bloqueados. Confira a conexão e tente novamente."
        onRetry={() => again((n) => n + 1)}
      />
    )
  if (state === 'locked')
    return (
      <>
        <Text>Use o PIN definido pelo responsável no Tutors. Se esqueceu, defina outro no Tutors.</Text>
        <Field
          label="PIN dos ajustes"
          secureTextEntry
          autoComplete="off"
          keyboardType="number-pad"
          maxLength={6}
          value={pin}
          editable={!busy}
          onChangeText={enter}
        />
        {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
        <Action label="Abrir ajustes" disabled={!/^[0-9]{6}$/.test(pin)} busy={busy} onPress={verify} />
      </>
    )
  return (
    <>
      {state === 'unprotected' && (
        <Text>Ajustes sem PIN. Um responsável pode proteger esta área em Hoje, no Tutors.</Text>
      )}
      {children}
    </>
  )
}
