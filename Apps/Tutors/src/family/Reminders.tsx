import { useState } from 'react'
import { StyleSheet, Switch, Text, View } from 'react-native'
import { Action } from '../ui'
import { reminders, type Preferences } from './reminderRules'
import type { Overview } from './types'

const options = [
  ['agenda','Atendimento nas próximas 24 horas'],
  ['pending','Presença a confirmar'],
  ['activity','Brincadeira registrada hoje'],
] as const

type Props = {
  data: Overview
  flags: Preferences
  onChange: (value: Preferences) => void
}

export function Reminders({ data, flags, onChange }: Props) {
  const [expanded, show] = useState(false)
  const hints = reminders(data, flags, new Date())
  const active = options.filter(([key]) => hints[key])
  return <View style={styles.panel}>
    {!!active.length && <Text style={styles.text}>{active.map(([,label]) => label).join(' · ')}</Text>}
    <Action variant="secondary" label={expanded ? 'Fechar avisos e ajuda' : 'Avisos e ajuda'} onPress={() => show(!expanded)} />
    {expanded && <>
      <Text accessibilityRole="header" style={styles.title}>O que lembrar?</Text>
      <Text style={styles.text}>Apenas nesta tela, para este perfil, até sair da conta. Nada aparece na tela bloqueada.</Text>
      {options.map(([key, label]) => <View key={key} style={styles.row}>
        <Text style={[styles.text, { flex: 1 }]}>{label}</Text>
        <Switch accessibilityLabel={label} value={flags[key]}
          onValueChange={value => onChange({ ...flags, [key]:value })} />
      </View>)}
      <Text accessibilityRole="header" style={styles.title}>Por onde começar em casa?</Text>
      <Text style={styles.text}>Em Orientações, veja o que foi combinado. Ofereça duas opções e espere a criança escolher. Um olhar ou gesto também vale.</Text>
      <Text style={styles.text}>Se ela pedir uma pausa, guardem a brincadeira para depois. Em Mensagens, o diário ajuda a contar ao profissional o que funcionou.</Text>
      <Text style={styles.text}>Abra Agenda para confirmar um horário. Veja em Progresso as rodadas sincronizadas. Se faltar alguma, confira a conexão do Kids.</Text>
    </>}
  </View>
}

const styles = StyleSheet.create({
  panel: { padding: 12, gap: 8, borderRadius: 16, backgroundColor: '#E2EFFA' },
  text: { color: '#173D59', fontSize: 16, lineHeight: 23 },
  title: { color: '#054776', fontSize: 19, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
})
