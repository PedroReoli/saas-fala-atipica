import { useGuide } from './useGuide'
import { Frame } from '../avatar/Portrait'
import { useCollection } from '../collection/useCollection'
import { Collection } from '../collection/Collection'
import { profiles, bound } from './preferences'
import {Adventure,landscape} from '../world/Adventure'
import {Customize} from '../support/Customize'
import {empty} from '../support/custom'
import { Practice } from '../screens/Practice'
import { SettingsGate } from './SettingsGate'
import { Studio } from '../avatar/Studio'
import { useAvatar } from '../avatar/useAvatar'
import { Board, Routine } from '../support/Board'
import { adjust, type Pace } from '../support/rules'
import { useEffect, useState, useCallback } from 'react'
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
  const book = useCollection(session)
  return <Frame.Provider value={book.album.wearing}>
    <Playroom {...{book, session, exit, notice}} />
  </Frame.Provider>
}

function Playroom({book, session, exit, notice}: {
  book: ReturnType<typeof useCollection>
  session: Session
  exit: (message: string) => void
  notice: string
}) {
  const [guide, guideTo] = useGuide()
  const [round, play] = useState<{game: GameId; level: number; adaptive: boolean}>()
  const game = round?.game
  const [settings, show] = useState(false)
  const [panel, open] = useState<'world' | 'avatar' | 'board' | 'routine' | 'practice' | 'album'>()
  const [adaptive, enable] = useState(false)
  const [pace, update] = useState<Partial<Record<GameId, Pace>>>({})
  const [places,decorate]=useState(landscape)
  const [custom,customize]=useState(empty)
  const avatar = useAvatar(session)
  const back = () => open(undefined)
  const prefs = usePreferences(session)
  const { level, sound, slow, calm } = prefs.options
  const [leaving, setLeaving] = useState(false)
  const [problem, setProblem] = useState('')
  const progress = useProgress(session)
  const { limits } = progress
  const [asking, ask] = useState(false)
  const start = useCallback((id: GameId) => {
    const active = limits.adaptive || adaptive
    play({ game: id, adaptive: active, level: bound(active ? pace[id]?.level ?? level : level, limits) })
  }, [limits, adaptive, pace, level])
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
  if (!prefs.ready || !avatar.ready || !book.ready) return <Screen><QueryState state="loading" /></Screen>
  if (panel === 'album') return <Collection {...{book, calm, back}} look={avatar.look} />
  if (panel === 'practice') return <Practice {...{session,back,sound,slow,calm}} />
  if (panel==='world') return <Adventure award={book.award} look={avatar.look} {...{calm,back,places}} update={decorate}/>
  if (panel === 'avatar') return <Studio {...{ avatar, calm, back }} />
  if (panel === 'board') return <Board phrases={custom.phrases} {...{ sound, slow, calm, back }} />
  if (panel === 'routine') return <Routine custom={custom.tasks} back={back} />
  if (game)
    return (
      <PlayScreen
        {...{ game, sound, slow, toggle, session, calm }}
        look={avatar.look}
        level={round.level}
        onSaved={(correct, wrong) => {
          book.award(game)
          if (round.adaptive) update(prev => ({
            ...prev,
            [game]: adjust({ level: round.level, streak: prev[game]?.level === round.level ? prev[game].streak : 0 }, correct, wrong),
          }))
        }}
        home={() => play(undefined)}
        refresh={progress.refresh}
      />
    )
  if (settings)
    return (
      <Screen>
        <Header title="Área do responsável" subtitle={session.name} onBack={() => show(false)} />
        <SettingsGate session={session} close={() => show(false)}>
        <Text style={{fontSize:20,fontWeight:'800',color:'#054776'}}>Perfil sensorial</Text>
        <Text>Escolha um início confortável. Cada opção ainda pode ser ajustada abaixo.</Text>
        {profiles.map(({label, sound: audio, calm: quiet, slow: voice}) => {
          const active = sound === audio && calm === quiet && slow === voice
          return <Action key={label} label={label + (active ? ' ✓' : '')} variant={active ? 'primary' : 'secondary'}
            disabled={prefs.saving} onPress={() => prefs.change({ sound: audio, calm: quiet, slow: voice })} />
        })}
        <Text style={{ fontSize: 18 }}>Como brincar</Text>
        <Action variant="secondary" disabled={prefs.saving} label={sound ? 'Desligar som' : 'Ligar som'} onPress={toggle} />
        <Action variant="secondary" disabled={prefs.saving} label={slow ? 'Usar voz normal' : 'Usar voz mais lenta'}
          onPress={() => prefs.change({ slow: !slow })} />
        <Action variant="secondary" disabled={prefs.saving} label={calm ? 'Usar menu colorido' : 'Usar menu tranquilo'}
          onPress={() => prefs.change({ calm: !calm })} />
        <Text>O menu tranquilo usa fundo neutro nas figuras e esconde as estrelas.</Text>
        <Text style={{ fontSize: 18 }}>Dificuldade</Text>
        <Text>Faixa atual: {limits.min} a {limits.max}. {limits.adaptive ? 'A equipe ativou a adaptação nas próximas rodadas.' : 'Você pode ativar a adaptação nesta sessão.'}</Text>
        {[1, 2, 3].filter(n => bound(n, limits) === n).map((n) => (
          <Action
            key={n}
            label={['Começar', 'Explorar', 'Desafiar'][n - 1] + (bound(level, limits) === n ? ' ✓' : '')}
            variant={bound(level, limits) === n ? 'primary' : 'secondary'}
            disabled={prefs.saving}
            onPress={() => { update({}); prefs.change({ level: n }) }}
          />
        ))}
        {!limits.adaptive && <Action label={adaptive ? 'Usar dificuldade fixa' : 'Adaptar nesta sessão'} variant="secondary"
          onPress={()=>{enable(!adaptive); update({})}}/>}
        <Text>O ajuste é separado por jogo. Duas rodadas seguidas sem erro aumentam um nível. Dois erros na mesma rodada reduzem um nível. Sair ou trocar o nível reinicia o ajuste.</Text>
        {asking ? <>
          <Text>Remover todas as medalhas, folhas e molduras deste aparelho?</Text>
          <Action label="Sim, apagar álbum" onPress={() => { book.clear(); ask(false) }}/>
          <Action label="Manter álbum" variant="secondary" onPress={() => ask(false)}/>
        </> : <Action label="Apagar álbum local" variant="secondary" onPress={() => ask(true)} />}
        {!!book.message && <Text accessibilityLiveRegion="polite">{book.message}</Text>}
        <Customize custom={custom} save={customize}/>
        <Action label="Apagar meu avatar" variant="secondary" busy={avatar.busy} onPress={() => void avatar.save(null)} />
        {!!avatar.message && <Text accessibilityLiveRegion="polite">{avatar.message}</Text>}
        {prefs.native ? (
          <>
            <Action label="Salvar neste aparelho" busy={prefs.saving} onPress={() => prefs.save()} />
            <Action label="Apagar preferências" variant="secondary" disabled={prefs.saving} onPress={() => prefs.save(true)} />
          </>
        ) : <Text>Na web, as preferências valem até sair ou recarregar.</Text>}
        {!!prefs.message && <Text accessibilityLiveRegion="polite">{prefs.message}</Text>}
        {progress.unavailable && <Text>Não foi possível atualizar todas as sugestões e níveis da equipe. Sincronize para tentar de novo.</Text>}
        {progress.total !== undefined && <Text>Rodadas confirmadas: {progress.total}</Text>}
        <Text>
          A enviar neste aparelho: {progress.pending}. Após sair, entre na mesma conta para retomar o envio.
        </Text>
        {!!notice && <Text>{notice}</Text>}
        {!!problem && <Text>{problem}</Text>}
        {!!progress.error && <QueryState state="error" message={progress.error} />}
        </SettingsGate>
        <Action label="Sincronizar" busy={progress.busy} onPress={progress.refresh} />
        <Action label="Sair da conta" variant="secondary" onPress={leave} />
      </Screen>
    )
  return (
    <DashboardScreen
      {...{ start, sound, toggle, calm, open, guide, guideTo }} look={avatar.look}
      offline={!!progress.error}
      suggested={progress.suggested}
      settings={() => show(true)}
      pending={progress.pending}
      achievements={progress.achievements}
    />
  )
}
