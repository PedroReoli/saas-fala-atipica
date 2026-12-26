import { useGuide } from './useGuide'
import { EnvironmentBadge } from '../components/EnvironmentBadge'
import { FamilyGuide, Pilot } from '../family/Pilot'
import { preferencesForSession } from '../family/reminderRules'
import { Continuity } from '../family/Continuity'
import { Privacy } from '../family/Privacy'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Screen, Action, Field, Header, QueryState } from '../ui'
import { Logo } from '../components/Logo'
import * as api from '../family/api'
import type { Child, Session } from '../family/types'
import { Family } from '../family/Family'

export function AppNavigator() {
  const [session, setSession] = useState<Session>()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function enter() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const value = await api.login(email.trim(), password)
      setPassword('')
      setSession(value)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Confira os dados e tente novamente.')
    } finally {
      setBusy(false)
    }
  }
  function leave() {
    if (!session) return
    setSession(undefined)
    setBusy(true)
    api
      .logout(session)
      .catch(() => setError('A saída neste aparelho foi concluída. O servidor não confirmou o encerramento.'))
      .finally(() => setBusy(false))
  }
  if (session) return <Profiles key={session.token} session={session} leave={leave} />
  return (
    <Screen>
      <Logo color="#054776" />
      <EnvironmentBadge />
      <Header
        title="Acompanhe em família"
        subtitle="Use sua conta de responsável. Para começar, peça um convite ao profissional da criança."
      />
      <Field
        label="E-mail"
        value={email}
        autoCapitalize="none"
        inputMode="email"
        autoComplete="email"
        onChangeText={setEmail}
      />
      <Field
        label="Senha"
        secureTextEntry
        value={password}
        autoComplete="current-password"
        onChangeText={setPassword}
        onSubmitEditing={enter}
      />
      {!!error && <QueryState state="error" message={error} />}
      <Action label="Entrar" busy={busy} disabled={!email.trim() || !password} onPress={enter} />
    </Screen>
  )
}

function Profiles({ session, leave }: { session: Session; leave: () => void }) {
  const [step, go] = useGuide()
  const [preferences] = useState(preferencesForSession)
  const [profiles, setProfiles] = useState<Child[]>()
  const [active, setActive] = useState<Child>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const request = useRef(0)
  const list = useCallback(
    async (auto = false, warning = '') => {
      const ticket = ++request.current
      setProfiles(undefined)
      setActive(undefined)
      setError('')
      setNotice(warning)
      setCode('')
      try {
        const result = await api.children(session)
        if (ticket !== request.current) return
        preferences.retain(new Set(result.map(item => item.id)))
        setProfiles(result)
        if (auto && result.length) setActive(result[0])
      } catch (e) {
        if (ticket === request.current)
          setError(e instanceof Error ? e.message : 'Não foi possível carregar os perfis.')
      }
    },
    [session, preferences],
  )
  useEffect(() => {
    void list(true)
    return () => {
      request.current++
    }
  }, [list])
  async function acceptInvite() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const child = await api.accept(session, code.trim())
      setCode('')
      setActive(child)
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : 'Não houve confirmação.') + ' Atualize a lista antes de repetir.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (active)
    return (
      <Family
        step={step} go={go}
        key={active.id}
        preferences={preferences}
        session={session}
        child={active}
        leave={leave}
        change={() => void list()}
        denied={() => void list(false, 'Confira os vínculos, a conta e a função antes de tentar novamente.')}
      />
    )
  return (
    <Screen>
      <Logo color="#054776" />
      <EnvironmentBadge />
      <Header title="Quem você acompanha?" subtitle={session.user.name} />
      {profiles && <><FamilyGuide step={step} go={go}/><Pilot session={session}/></>}
      {!!notice && <QueryState state="denied" message={notice} />}
      {!!error && <QueryState state="error" message={error} onRetry={() => void list()} />}
      {!profiles && !error && <QueryState state="loading" />}
      {profiles && (
        <>
          {profiles.map((child) => (
            <Action key={child.id} label={child.name} disabled={busy} onPress={() => setActive(child)} />
          ))}
          {!profiles.length && (
            <QueryState
              state="empty"
              message="Peça o código de convite ao profissional que acompanha a criança. A família entra por convite e não precisa comprar uma licença."
            />
          )}
          <Field
            label="Código de convite"
            autoCapitalize="none"
            autoCorrect={false}
            value={code}
            onChangeText={setCode}
          />
          <Action
            label="Aceitar convite"
            busy={busy}
            disabled={code.trim().length !== 43}
            variant="secondary"
            onPress={acceptInvite}
          />
        </>
      )}
      {profiles && <Continuity session={session} done={() => void list()} />}
      <Privacy session={session} />
      <Action label="Sair da conta" disabled={busy} variant="secondary" onPress={leave} />
    </Screen>
  )
}
