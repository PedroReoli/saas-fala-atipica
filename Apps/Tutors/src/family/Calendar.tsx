import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { randomUUID } from 'expo-crypto'
import { z } from 'zod'
import { Action, Field, QueryState } from '../ui'
import { calendar, civilDay } from './home'
import { ApiError, request } from './api'
import type { Appointment, Session } from './types'

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const receipt = z.strictObject({ id: z.uuid() })
const page = z.strictObject({ items: z.array(receipt.extend({
  kind: z.enum(['activity', 'event']), day: z.iso.date(), starts: time, content: z.string().max(250),
})).max(70) })
const format = (date: Date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
type Props = { now: Date; visits: Appointment[]; session: Session; childId: string; denied: () => void }

export function Calendar({ now, visits, session, childId, denied }: Props) {
  const [offset, setOffset] = useState(0)
  const [index, select] = useState(0)
  const [reload, refresh] = useState(0)
  const [busy, working] = useState(false)
  const days = calendar(visits, now, offset)
  const from = civilDay(days[0].date)
  const path = '/children/' + encodeURIComponent(childId) + '/home'
  const [data, show] = useState<{ from: string; rows: z.infer<typeof page>['items'] | null }>()
  const deny = useRef(denied)
  deny.current = denied
  useEffect(() => {
    let active = true
    show(undefined)
    request(path + '?from=' + from, page, session)
      .then(value => { if (active) show({ from, rows: value.items }) })
      .catch(error => {
        if (!active) return
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) deny.current()
        else show({ from, rows: null })
      })
    return () => { active = false }
  }, [path, session, from, reload, visits])
  const ready = data?.from === from ? data.rows : undefined
  const grouped = useMemo(() => {
    const groups = new Map<string, z.infer<typeof page>['items']>()
    for (const r of ready ?? []) {
      const items = groups.get(r.day) ?? []
      items.push(r)
      groups.set(r.day, items)
    }
    return groups
  }, [ready])
  const selected = civilDay(days[index].date)
  function move(n: number) {
    setOffset(n)
    select(0)
  }
  return <View style={styles.card}>
    <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>
      {format(days[0].date)} a {format(days[6].date)} · {days[6].date.getFullYear()}
    </Text>
    <Text style={styles.body}>Escolha um dia para organizar a rotina ou guardar uma lembrança.</Text>
    {days.map(({ date, visits }, i) => {
      const count = grouped.get(civilDay(date))?.length ?? 0
      return <Pressable key={+date} accessibilityRole="button" disabled={busy}
        accessibilityState={{ selected: i === index }} onPress={() => select(i)}
        style={[styles.line, i === index && styles.selected]}>
        <Text style={styles.day}>{civilDay(date) === civilDay(now) ? 'Hoje · agenda' : date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' })}</Text>
        <View style={{ flex: 1 }}>
          {visits.length > 0 && <Text style={styles.times}>Consulta · {visits.map(v =>
            new Date(v.startsAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })).join(' · ')}</Text>}
          {!!count && <Text style={styles.times}>Em casa · {count}</Text>}
          {!visits.length && !count && <Text style={styles.body}>{ready ? 'Livre' : 'Sem consulta'}</Text>}
        </View>
      </Pressable>
    })}
    <View style={styles.controls}>
      <Action variant="secondary" label="Semana anterior" disabled={busy || offset <= -52} onPress={() => move(offset - 1)} />
      <Action variant="secondary" label="Próxima semana" disabled={busy || offset >= 52} onPress={() => move(offset + 1)} />
      {!!offset && <Action variant="secondary" label="Voltar à semana atual" disabled={busy} onPress={() => move(0)} />}
    </View>
    <Text style={styles.body}>As consultas podem ser confirmadas na lista abaixo.</Text>
    {ready === null ? <QueryState state="error" message="Não foi possível consultar os registros de casa." onRetry={() => refresh(n => n + 1)} /> :
      <Day key={selected} {...{ path, session, busy, working, deny }} rows={ready ? grouped.get(selected) ?? [] : undefined}
        day={selected} date={format(days[index].date)} reload={() => refresh(n => n + 1)} />}
  </View>
}

type DayProps = Pick<Props, 'session'> & {
  path: string; day: string; date: string; rows?: z.infer<typeof page>['items']
  busy: boolean; working: (value: boolean) => void; reload: () => void; deny: { current: () => void }
}
function Day({ session, day, date, path, rows, busy, working, reload, deny }: DayProps) {
  const [kind, choose] = useState<'event' | 'activity'>()
  const [starts, setTime] = useState('')
  const [content, edit] = useState('')
  const [remove, ask] = useState('')
  const [notice, say] = useState('')
  const lock = useRef(false)
  const pending = useRef<{ key: string; requestId: string } | undefined>(undefined)
  async function save(id?: string) {
    if (lock.current) return
    lock.current = true
    working(true)
    say('')
    try {
      if (id) await request(path + '/' + id, receipt, session, 'DELETE')
      else {
        const body = { day, starts, kind, content: content.trim() }
        const key = JSON.stringify(body)
        if (pending.current?.key !== key) pending.current = { key, requestId: randomUUID() }
        await request(path, receipt, session, 'POST', { ...body, requestId: pending.current.requestId })
        pending.current = undefined
        edit('')
        setTime('')
        choose(undefined)
      }
      say(id ? 'Registro apagado.' : 'Guardado no seu calendário.')
      ask('')
      reload()
    } catch (error) {
      if (error instanceof ApiError && [401,403].includes(error.status)) deny.current()
      else {
        say(error instanceof ApiError && error.status === 409 ? 'Confira os registros. Cada dia comporta até dez itens.' : 'Não foi possível confirmar. Confira a lista antes de repetir.')
        reload()
      }
    } finally {
      working(false)
      lock.current = false
    }
  }
  return <View style={styles.private}>
    <Text style={styles.heading} accessibilityRole="header">Em casa · {date}</Text>
    <Text style={styles.body}>Só você vê estes registros. Não são enviados à equipe nem geram alarmes.</Text>
    {!!notice && <Text accessibilityLiveRegion="polite" style={styles.times}>{notice}</Text>}
    {!rows && <QueryState state="loading" />}
    {rows?.map(row => <View key={row.id} style={{ gap: 6 }}>
      <Text style={styles.times}>{row.starts} · {row.kind === 'event' ? 'Acontecimento' : 'Atividade'}</Text>
      <Text style={styles.body}>{row.content}</Text>
      {remove === row.id ? <>
        <Action label="Confirmar exclusão" busy={busy} onPress={() => save(row.id)} />
        <Action label="Manter registro" disabled={busy} variant="secondary" onPress={() => ask('')} />
      </> : <Action label={'Apagar item das ' + row.starts} variant="secondary" disabled={busy} onPress={() => ask(row.id)} />}
    </View>)}
    {rows?.length === 10 && <Text style={styles.body}>Este dia chegou ao limite de dez registros.</Text>}
    {(!rows || rows.length < 10) && <>
      <Action label="Planejar atividade" variant={kind === 'activity' ? 'primary' : 'secondary'} disabled={busy} onPress={() => choose('activity')} />
      <Action label="Registrar acontecimento" variant={kind === 'event' ? 'primary' : 'secondary'} disabled={busy} onPress={() => choose('event')} />
      {kind && <>
        <Field label="Horário em casa (HH:MM)" placeholder="18:30" value={starts} onChangeText={setTime} editable={!busy} maxLength={5}
          error={starts.length === 5 && !time.safeParse(starts).success ? 'Use um horário de 00:00 a 23:59.' : undefined} />
        <Field label={kind === 'event' ? 'O que aconteceu?' : 'O que vocês planejaram?'} value={content} onChangeText={edit} editable={!busy} maxLength={250} multiline />
        <Action label="Guardar no calendário" busy={busy} disabled={!rows || !content.trim() || !time.safeParse(starts).success} onPress={() => save()} />
      </>}
    </>}
  </View>
}
const styles = StyleSheet.create({
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, gap: 10 },
  heading: { fontSize: 19, color: '#054776', fontWeight: '700' },
  private: { backgroundColor: '#F0F8FE', borderRadius: 14, padding: 12, gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8, padding: 8, borderRadius: 12, borderWidth: 1, borderColor: '#D5E3EF' },
  selected: { borderColor: '#054776', backgroundColor: '#E2F3FF' },
  day: { fontSize: 16, minWidth: 74, color: '#405970' },
  times: { fontSize: 16, color: '#054776', fontWeight: '700' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  body: { color: '#284C64', fontSize: 16, lineHeight: 23 },
})
