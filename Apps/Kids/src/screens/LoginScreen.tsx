import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { Logo } from '../components/Logo'
import { Screen, Header, Action, Field, QueryState } from '../ui'
import { login, type Session } from '../sync'

export function LoginScreen({ onLogin, notice }: { onLogin: (session: Session) => void; notice?: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [help, setHelp] = useState(false)
  async function submit() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      onLogin(await login(email.trim(), password))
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
        onSubmitEditing={submit}
      />
      {!!error && <QueryState state="error" message={error} />}
      <Action label="Entrar" busy={busy} disabled={!email.trim() || !password} onPress={submit} />
      <Action variant="secondary" label="Como obter acesso?" onPress={() => setHelp(!help)} />
      {help && (
        <>
          <Text style={{ fontSize: 17 }}>
            Um adulto pode solicitar acesso por e-mail. Não inclua nome, foto ou informações de saúde da
            criança.
          </Text>
          <Action
            label="Abrir e-mail"
            variant="secondary"
            onPress={() => {
              Linking.openURL('mailto:pedrosousa2160@gmail.com?subject=Solicitar%20acesso').catch(() =>
                setError('Abra o seu aplicativo de e-mail e tente novamente.'),
              )
            }}
          />
        </>
      )}
    </Screen>
  )
}
