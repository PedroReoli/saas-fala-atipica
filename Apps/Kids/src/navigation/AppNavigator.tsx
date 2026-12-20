import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { Action, Header, Screen, QueryState } from '../ui'
import { LoginScreen } from '../screens/LoginScreen'
import { DashboardScreen } from '../screens/DashboardScreen'
import { PlayScreen } from '../screens/PlayScreen'
import { logout, type Session } from '../sync'
import type { GameId } from '../games/types'
import { remember, resume } from './sessionVault'
import { usePreferences } from './usePreferences'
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
  const prefs = usePreferences(session)
  const { level, sound, slow, calm } = prefs.options
  const [leaving, setLeaving] = useState(false)
  const [problem, setProblem] = useState('')
  const progress = useProgress(session)
  const toggle = () => prefs.change({ sound: !sound })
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
  if (!prefs.ready) return <Screen><QueryState state="loading" /></Screen>
  if (game)
    return (
      <PlayScreen
        {...{ game, level, sound, slow, toggle, session }}
        home={() => start(undefined)}
        refresh={progress.refresh}
      />
    )
  if (settings)
    return (
      <Screen>
        <Header title="Área do responsável" subtitle={session.name} onBack={() => show(false)} />
        <Text style={{ fontSize: 18 }}>Como brincar</Text>
        <Action variant="secondary" disabled={prefs.saving} label={sound ? 'Desligar som' : 'Ligar som'} onPress={toggle} />
        <Action variant="secondary" disabled={prefs.saving} label={slow ? 'Usar voz normal' : 'Usar voz mais lenta'}
          onPress={() => prefs.change({ slow: !slow })} />
        <Action variant="secondary" disabled={prefs.saving} label={calm ? 'Usar menu colorido' : 'Usar menu tranquilo'}
          onPress={() => prefs.change({ calm: !calm })} />
        <Text>O menu tranquilo usa fundo neutro nas figuras e esconde as estrelas.</Text>
        <Text style={{ fontSize: 18 }}>Dificuldade</Text>
        {[1, 2, 3].map((n) => (
          <Action
            key={n}
            label={['Começar', 'Explorar', 'Desafiar'][n - 1] + (level === n ? ' ✓' : '')}
            variant={level === n ? 'primary' : 'secondary'}
            disabled={prefs.saving}
            onPress={() => prefs.change({ level: n })}
          />
        ))}
        {prefs.native ? (
          <>
            <Action label="Salvar neste aparelho" busy={prefs.saving} onPress={() => prefs.save()} />
            <Action label="Apagar preferências" variant="secondary" disabled={prefs.saving} onPress={() => prefs.save(true)} />
          </>
        ) : <Text>Na web, as preferências valem até sair ou recarregar.</Text>}
        {!!prefs.message && <Text accessibilityLiveRegion="polite">{prefs.message}</Text>}
        {progress.unavailable && <Text>Não foi possível consultar os jogos sugeridos. Sincronize para tentar de novo.</Text>}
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
      {...{ start, sound, toggle, calm }}
      suggested={progress.suggested}
      settings={() => show(true)}
      pending={progress.pending}
      achievements={progress.achievements}
    />
  )
}
