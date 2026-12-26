import { EnvironmentBadge } from '../components/EnvironmentBadge'
import { FamilyGuide, Pilot } from './Pilot'
import { Bulletins } from './Bulletins'
import { FamilySpace } from './FamilySpace'
import { Reminders } from './Reminders'
import type { preferencesForSession } from './reminderRules'
import { SettingsPin } from './SettingsPin'
import { Plan } from './Plan'
import { Logo } from '../components/Logo'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { io } from 'socket.io-client'
import { SOCKET_URL } from '../config/api'
import { Action, QueryState, Screen } from '../ui'
import { Activity } from './Activity'
import { Sharing } from './Sharing'
import { createDrafts } from './drafts'
import { ApiError, confirm, load } from './api'
import type { Appointment, Child, Overview, Session } from './types'

const sections = ['Hoje', 'Progresso', 'Agenda', 'Orientações', 'Mensagens', 'Vínculos', 'Em casa'] as const
type Section = (typeof sections)[number]
type Props = { step:number;go:(n:number)=>void;preferences: ReturnType<typeof preferencesForSession>; child: Child; session: Session; change: () => void; leave: () => void; denied: () => void }

export function Family({ step,go,child, session, change, leave, denied, preferences }: Props) {
  const [flags, setFlags] = useState(() => preferences.get(child.id))
  const [section, open] = useState<Section>('Hoje')
  const [data, setData] = useState<Overview>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [drafts] = useState(createDrafts)
  const sequence = useRef(0)
  const mounted = useRef(true)
  const deniedRef = useRef(denied)
  deniedRef.current = denied
  const refresh = useCallback(async () => {
    if (!mounted.current) return
    const ticket = ++sequence.current
    setError('')
    try {
      const result = await load(session, child.id)
      if (ticket !== sequence.current) return
      drafts.retain(result.contacts)
      setData(result)
    } catch (e) {
      if (ticket !== sequence.current) return
      setData(undefined)
      if (e instanceof ApiError && [401, 403, 404].includes(e.status)) {
        drafts.retain([])
        deniedRef.current()
      } else setError(e instanceof Error ? e.message : 'Falha ao consultar as atividades.')
    }
  }, [session, child.id, drafts])
  useEffect(() => {
    mounted.current = true
    const invalidateRequests = () => {
      sequence.current++
    }
    void refresh()
    const socket = io(SOCKET_URL, { auth: { token: session.token }, transports: ['websocket'] })
    socket.on('activity.changed', (event) => {
      if (event?.childId === child.id) void refresh()
    })
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh()
    })
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refresh()
    }, 60000)
    return () => {
      mounted.current = false
      invalidateRequests()
      clearInterval(timer)
      subscription.remove()
      socket.disconnect()
    }
  }, [refresh, session, child.id])
  async function confirmTime(item: Appointment) {
    if (busy) return
    setBusy(true)
    setNotice('')
    try {
      const saved = await confirm(session, child.id, item)
      if (saved.confirmed) setNotice('Presença confirmada.')
    } catch (e) {
      setNotice(
        e instanceof ApiError && e.status === 409
          ? 'O horário mudou. Confira a agenda atualizada.'
          : 'A confirmação não chegou. Confira a agenda antes de repetir.',
      )
    } finally {
      await refresh()
      setBusy(false)
    }
  }
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={styles.bar}>
        <Logo showText={false} />
        <Text style={styles.name} accessibilityRole="header">
          {child.name}
        </Text>
        <Pressable accessibilityRole="button" onPress={change} style={styles.switch}>
          <Text style={styles.link}>Trocar criança</Text>
        </Pressable>
      </View>
      <Screen key={section}>
        <EnvironmentBadge />
        <View style={styles.nav}>
          {sections.map((label) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: label === section }}
              key={label}
              style={[styles.item, label === section && styles.selected]}
              onPress={() => {
                setNotice('')
                open(label)
              }}
            >
              <Text style={[styles.link, label === section && { color: 'white' }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {section === 'Hoje' && <><FamilyGuide step={step} go={go}/><Pilot session={session}/></>}
        {!!notice && (
          <Text accessibilityLiveRegion="polite" style={styles.link}>
            {notice}
          </Text>
        )}
        {section === 'Hoje' && data && !error && (
          <Reminders data={data} flags={flags} onChange={value => {
            preferences.set(child.id, value)
            setFlags(value)
          }} />
        )}
        {section === 'Orientações' && data && !error && (
          <Plan session={session} childId={child.id} overview={data} />
        )}
        {error ? (
          <QueryState state="error" message={error} onRetry={refresh} />
        ) : !data ? (
          <QueryState state="loading" />
        ) : section === 'Em casa' ? (
          <FamilySpace key={child.id} {...{ session, data, denied }} childId={child.id} />
        ) : section === 'Hoje' || section === 'Agenda' || section === 'Progresso' ? (
          <Activity childId={child.id} {...{ section, data, open, busy, session, denied }} confirm={confirmTime} />
        ) : (
          <Sharing
            {...{ section, session, child, data, refresh, drafts }}
            denied={() => {
              if (mounted.current) denied()
            }}
          />
        )}
        {section === "Hoje" && !!data && !error && <Bulletins session={session} />}
        {section === "Hoje" && !!data && !error && <SettingsPin key={child.id} session={session} childId={child.id} />}
        <Action label="Atualizar" variant="secondary" onPress={refresh} />
        <Action label="Sair da conta" variant="secondary" onPress={leave} />
      </Screen>
    </SafeAreaView>
  )
}
const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  name: { flexGrow: 1, color: '#054776', fontSize: 21, fontWeight: '800', flexShrink: 1 },
  switch: { minHeight: 48, justifyContent: 'center' },
  link: { fontWeight: '700', fontSize: 16, color: '#054776' },
  nav: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    backgroundColor: '#e2effa',
    borderRadius: 12,
    paddingHorizontal: 10,
    flexGrow: 1,
  },
  selected: { backgroundColor: '#054776' },
})
