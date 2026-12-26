import { Celebration } from '../avatar/Celebration'
import type { Look } from '../avatar/model'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, BackHandler, Text, View } from 'react-native'
import * as Speech from 'expo-speech'
import { randomUUID } from 'expo-crypto'
import { Action, Header, QueryState, Screen } from '../ui'
import { ClassicGame } from '../games/classic'
import { ExploreGame } from '../games/explore'
import { isExploration } from '../games/explore/rules'
import { NewGame } from '../games/new'
import type { GameId } from '../games/types'
import { COLORS } from '../constants/colors'
import { together } from '../games/together'
import { choices } from './choices'
import { enqueue, type Session, type Attempt } from '../sync'

interface Props {
  look: Look
  calm: boolean
  onSaved: (correct:number,wrong:number)=>void
  session: Session
  game: GameId
  level: number
  sound: boolean
  slow: boolean
  toggle: () => void
  home: () => void
  refresh: () => Promise<void>
}
export function PlayScreen({ look, calm, onSaved, session, game, level, sound, slow, toggle, home, refresh }: Props) {
  const [idea, setIdea] = useState<number>()
  const [paused, setPaused] = useState(false)
  const [restart, setRestart] = useState(0)
  const [completed, setCompleted] = useState<Attempt>()
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [voice, setVoice] = useState('')
  const start = useRef(Date.now())
  const elapsed = useRef(0)
  const finished = useRef(false)
  const serial = useRef(0)
  const stop = useCallback(() => {
    serial.current++
    Speech.stop().catch(() => setVoice('Use as figuras e o texto.'))
  }, [])
  const speak = useCallback(
    (text: string) => {
      if (!sound) {
        setVoice('O som está desligado. Você pode jogar pelas figuras.')
        return
      }
      setVoice('')
      const current = ++serial.current
      const unavailable = () => {
        if (current === serial.current) setVoice('Voz indisponível. Use o texto e as figuras.')
      }
      Speech.stop()
        .then(() => {
          if (current === serial.current)
            Speech.speak(text, { language: 'pt-BR', rate: slow ? 0.65 : 0.85, onError: unavailable })
        })
        .catch(unavailable)
    },
    [sound, slow],
  )
  const pause = useCallback(() => {
    if (paused || finished.current) return
    elapsed.current += Date.now() - start.current
    stop()
    setPaused(true)
  }, [paused, stop])
  useEffect(() => {
    const state = AppState.addEventListener('change', (value) => {
      if (value !== 'active') {
        if (finished.current || paused) stop()
        else pause()
      }
    })
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (saved) home()
      else pause()
      return true
    })
    return () => {
      state.remove()
      back.remove()
    }
  }, [pause, paused, saved, home, stop])
  useEffect(() => stop, [stop])
  async function save(attempt: Attempt) {
    setSaveError(false)
    try {
      await enqueue(session, attempt)
      setSaved(true)
      onSaved(attempt.correct,attempt.wrong)
      void refresh()
    } catch {
      setSaveError(true)
    }
  }
  function finish(correct: number, wrong: number) {
    if (finished.current || paused) return
    finished.current = true
    stop()
    setVoice('')
    const attempt = {
      game,
      requestId: randomUUID(),
      level,
      correct,
      wrong,
      category: game,
      seconds: Math.min(
        86400,
        Math.max(0, Math.round((elapsed.current + Date.now() - start.current) / 1000)),
      ),
      playedAt: new Date().toISOString(),
    }
    setCompleted(attempt)
    void save(attempt)
  }
  const invitation = idea === undefined ? (
    <Action variant="secondary" label="Brincar em dupla sem tela" onPress={() => setIdea(0)} />
  ) : (
    <View style={{ gap: 12, padding: 16, borderRadius: 20, backgroundColor: COLORS.TEXT_WHITE }}>
      <Text accessibilityRole="header" style={{ color: COLORS.BACKGROUND_BLUE, fontWeight: '800', fontSize: 21 }}>
        Vamos brincar em dupla?
      </Text>
      <Text accessibilityLiveRegion="polite" style={{ color: COLORS.BACKGROUND_BLUE, fontSize: 19 }}>
        {together[game][idea]}
      </Text>
      {sound && <Action label="Ouvir ideia" onPress={() => speak(together[game][idea])} />}
      {!!voice && <Text accessibilityLiveRegion="polite">{voice}</Text>}
      <Action variant="secondary" label="Outra ideia" onPress={() => {
        stop()
        setIdea((idea + 1) % together[game].length)
      }} />
    </View>
  )
  if (completed)
    return (
      <Screen>
        <View style={{alignItems:'center'}}><Celebration {...{look,calm}} /></View>
        <Header title="Você conseguiu!" subtitle={choices[game][0]} />
        {!saved && !saveError && <QueryState state="loading" message="Salvando neste aparelho…" />}
        {saveError && (
          <QueryState
            state="error"
            message="Não foi possível guardar a rodada. Libere espaço e tente de novo."
            onRetry={() => void save(completed)}
          />
        )}
        {saved && (
          <>
            <QueryState state="success" message="Rodada guardada neste aparelho." />
            <Action label="Escolher outro jogo" onPress={home} />
            {invitation}
          </>
        )}
      </Screen>
    )
  const Game = isExploration(game) ? ExploreGame : game === 'memoria-auditiva' || game === 'monte-a-frase' ? NewGame : ClassicGame
  return (
    <Screen>
      {paused && (
        <>
          <Header title="Vamos descansar?" subtitle="A brincadeira está em pausa." />
          <Action
            label="Continuar"
            onPress={() => {
              stop()
              setIdea(undefined)
              start.current = Date.now()
              setPaused(false)
            }}
          />
          <Action
            variant="secondary"
            label="Recomeçar"
            onPress={() => {
              stop()
              setIdea(undefined)
              start.current = Date.now()
              elapsed.current = 0
              setRestart(restart + 1)
              setPaused(false)
            }}
          />
          <Action variant="secondary" label="Sair sem concluir" onPress={home} />
          {invitation}
        </>
      )}
      <View style={{ display: paused ? 'none' : 'flex', gap: 14 }}>
        <Header title={choices[game][0]} />
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Action label="Pausar" variant="secondary" onPress={pause} />
          <Action
            label={sound ? 'Sem som' : 'Com som'}
            variant="secondary"
            onPress={() => {
              stop()
              toggle()
              setVoice('')
            }}
          />
        </View>
        {!!voice && <Text accessibilityLiveRegion="polite">{voice}</Text>}
        <Game key={restart} game={game} level={level} speak={speak} onFinish={finish} />
      </View>
    </Screen>
  )
}
