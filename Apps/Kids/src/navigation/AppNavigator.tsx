import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { Action, Header, Screen, QueryState } from '../ui'
import { LoginScreen } from '../screens/LoginScreen'
import { DashboardScreen } from '../screens/DashboardScreen'
import { PlayScreen } from '../screens/PlayScreen'
import { logout, type Session } from '../sync'
import type { GameId } from '../games/types'
import { remember, resume } from './sessionVault'
import { useProgress } from './useProgress'

export function AppNavigator() {
  const [session, setSession] = useState<Session | null>()
  const [notice, setNotice] = useState('')
  useEffect(() => {
    resume()
      .then(setSession)
      .catch(() => {
        setNotice('Entre novamente para continuar.')
        setSession(null)
      })
  }, [])
  if (session === undefined)
    return (
      <Screen>
        <QueryState state="loading" />
      </Screen>
    )
  if (!session)
    return (
      <LoginScreen
        notice={notice}
        onLogin={(value) => {
          remember(value)
            .then(() => setNotice(''))
            .catch(() => setNotice('Ao reabrir, entre novamente.'))
            .finally(() => setSession(value))
        }}
      />
    )
  return (
    <Home
      key={session.token}
      session={session}
      notice={notice}
      exit={(message) => {
        setNotice(message)
        setSession(null)
      }}
    />
  )
}
function Home({
  session,
  exit,
  notice,
}: {
  session: Session
  exit: (message: string) => void
  notice: string
}) {
  const [game, start] = useState<GameId>()
  const [settings, show] = useState(false)
  const [level, setLevel] = useState(1)
  const [sound, setSound] = useState(true)
  const [leaving, setLeaving] = useState(false)
  const [problem, setProblem] = useState('')
  const progress = useProgress(session)
  const toggle = () => setSound(!sound)
  async function leave() {
    setLeaving(true)
    try {
      await remember(null)
    } catch {
      setProblem('Não foi possível apagar o acesso local. Tente sair novamente.')
      setLeaving(false)
      return
    }
    try {
      await logout(session)
      exit('')
    } catch {
      exit('Você saiu deste aparelho. Não foi possível confirmar o encerramento no servidor.')
    }
  }
  if (progress.expired || leaving)
    return (
      <Screen>
        <QueryState
          state={leaving ? 'loading' : 'denied'}
          message={leaving ? 'Saindo…' : 'Acesso interrompido. Peça a um adulto para entrar novamente.'}
        />
        {!!problem && <Text>{problem}</Text>}
        {!leaving && <Action label="Voltar ao início" onPress={leave} />}
      </Screen>
    )
  if (game)
    return (
      <PlayScreen
        {...{ game, level, sound, toggle, session }}
        home={() => start(undefined)}
        refresh={progress.refresh}
      />
    )
  if (settings)
    return (
      <Screen>
        <Header title="Área do responsável" subtitle={session.name} onBack={() => show(false)} />
        <Text style={{ fontSize: 18 }}>Dificuldade nesta sessão</Text>
        {[1, 2, 3].map((n) => (
          <Action
            key={n}
            label={['Começar', 'Explorar', 'Desafiar'][n - 1] + (level === n ? ' ✓' : '')}
            variant={level === n ? 'primary' : 'secondary'}
            onPress={() => setLevel(n)}
          />
        ))}
        {progress.total !== undefined && <Text>Rodadas confirmadas: {progress.total}</Text>}
        <Text>
          A enviar neste aparelho: {progress.pending}. Após sair, entre na mesma conta para retomar o envio.
        </Text>
        {!!notice && <Text>{notice}</Text>}
        {!!problem && <Text>{problem}</Text>}
        {!!progress.error && <QueryState state="error" message={progress.error} />}
        <Action label="Sincronizar" busy={progress.busy} onPress={progress.refresh} />
        <Action label="Sair da conta" variant="secondary" onPress={leave} />
      </Screen>
    )
  return (
    <DashboardScreen
      {...{ start, sound, toggle }}
      settings={() => show(true)}
      pending={progress.pending}
      achievements={progress.achievements}
    />
  )
}
