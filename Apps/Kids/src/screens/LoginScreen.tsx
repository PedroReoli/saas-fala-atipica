import { EnvironmentBadge } from '../components/EnvironmentBadge'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Logo } from '../components/Logo'
import { Screen, Header, Action, Field, QueryState } from '../ui'
import { login, type Session } from '../sync'

export function LoginScreen({ onLogin, notice }: { onLogin: (session: Session) => void; notice?: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [code, setCode] = useState('')
  const [help, setHelp] = useState(false)
  async function submit() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      onLogin(await login(email.trim(), password, code))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Screen>
      <View style={{ alignItems: 'center', paddingTop: 24 }}>
        <Logo size="large" color="#054776" />
      </View>
      <EnvironmentBadge />
      <Header title="Vamos brincar?" subtitle="Peça a um adulto para entrar com a conta da criança." />
      {!!notice && <QueryState state="offline" message={notice} />}
      <Field
        label="E-mail da criança"
        inputMode="email"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        label="Senha"
        value={password}
        secureTextEntry
        autoComplete="current-password"
        onChangeText={setPassword}
        onSubmitEditing={help ? undefined : submit}
      />
      {help && (
        <>
          <Text style={{ fontSize: 17 }}>
            O profissional convida o responsável. No Tutors, o responsável gera um convite para a conta da
            criança. Use o código apenas no primeiro acesso.
          </Text>
          <Field
            label="Código do Tutors"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            editable={!busy}
            value={code}
            onChangeText={setCode}
            onSubmitEditing={submit}
          />
        </>
      )}
      {!!error && <QueryState state="error" message={error} />}
      <Action label={code.trim() ? 'Aceitar convite e entrar' : 'Entrar'} busy={busy}
        disabled={!email.trim() || !password} onPress={submit} />
      <Action variant="secondary" label={help ? 'Entrar sem convite' : 'Primeiro acesso com convite'}
        disabled={busy} onPress={() => {
          setCode('')
          setError('')
          setHelp(!help)
        }} />
    </Screen>
  )
}
