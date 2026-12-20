import { Privacy } from '../family/Privacy'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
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
      <Header
        title="Acompanhe em família"
        subtitle="Entre com a conta do responsável para consultar atividades e atendimentos."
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
  const [profiles, setProfiles] = useState<Child[]>()
  const [active, setActive] = useState<Child>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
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
      setName('')
      try {
        const result = await api.children(session)
        if (ticket !== request.current) return
        setProfiles(result)
        if (auto && result.length) setActive(result[0])
      } catch (e) {
        if (ticket === request.current)
          setError(e instanceof Error ? e.message : 'Não foi possível carregar os perfis.')
      }
    },
    [session],
  )
  useEffect(() => {
    void list(true)
    return () => {
      request.current++
    }
  }, [list])
  async function add(invite: boolean) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const child = invite
        ? await api.accept(session, code.trim())
        : await api.createChild(session, name.trim())
      setName('')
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
        key={active.id}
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
      <Header title="Quem você acompanha?" subtitle={session.user.name} />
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
              message="Você ainda não acompanha uma criança. Use o convite de quem já cadastrou o perfil ou crie o primeiro."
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
            onPress={() => add(true)}
          />
          <View style={{ gap: 10 }}>
            <Text>Crie um perfil apenas se a criança ainda não tiver cadastro.</Text>
            <Field label="Nome da criança" maxLength={120} value={name} onChangeText={setName} />
            <Action
              label="Cadastrar criança"
              variant="secondary"
              disabled={!name.trim()}
              busy={busy}
              onPress={() => add(false)}
            />
          </View>
        </>
      )}
      <Privacy session={session} />
      <Action label="Sair da conta" disabled={busy} variant="secondary" onPress={leave} />
    </Screen>
  )
}
