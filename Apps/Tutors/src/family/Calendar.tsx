import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Action } from '../ui'
import { calendar } from './home'
import type { Appointment } from './types'

export function Calendar({ now, visits }: { now: Date; visits: Appointment[] }) {
  const [offset, setOffset] = useState(0)
  const days = calendar(visits, now, offset)
  const format = (date: Date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
  return <View style={styles.card}>
    <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>
      {format(days[0].date)} a {format(days[6].date)}
    </Text>
    {days.map(({ date, visits }) => <View key={+date} style={styles.line}>
      <Text style={styles.day}>{date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' })}</Text>
      <Text style={styles.times}>{visits.length ? visits.map(v =>
        new Date(v.startsAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })).join(' · ') : 'Sem próximos horários'}</Text>
    </View>)}
    <View style={styles.controls}>
      <Action variant="secondary" label="Semana anterior" disabled={!offset} onPress={() => setOffset(offset - 1)} />
      <Action variant="secondary" label="Próxima semana" disabled={offset >= 52} onPress={() => setOffset(offset + 1)} />
    </View>
    <Text>Confira os detalhes e confirme a presença na lista completa abaixo.</Text>
  </View>
}
const styles = StyleSheet.create({
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, gap: 10 },
  heading: { fontSize: 19, color: '#054776', fontWeight: '700' },
  line: { flexDirection: 'row', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderColor: '#E2EBF5' },
  day: { fontSize: 16, minWidth: 90, color: '#405970' },
  times: { fontSize: 16, flex: 1, color: '#054776', fontWeight: '600' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})
