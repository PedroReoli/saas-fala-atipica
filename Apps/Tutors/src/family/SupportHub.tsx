import { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import { Heart } from 'lucide-react-native'
import { Action } from '../ui'

const options = [
  { label: 'Hoje foi difícil', body: 'Você também pode fazer uma pausa. Se quiser, anote o que foi difícil e o que trouxe conforto. Seu diário é privado.', action: 'Escrever no diário privado', target: 'Em casa' },
  { label: 'Quero uma ideia', body: 'Escolham uma brincadeira que já faz parte do dia. Vale apontar, fazer um gesto ou apenas observar. Veja também as propostas que a equipe compartilhou.', action: 'Consultar a equipe', target: 'Orientações' },
  { label: 'Quero lembrar uma conquista', body: 'Que momento fez vocês sorrirem? Escolha um dia e guarde esse acontecimento no seu calendário particular.', action: 'Abrir calendário de casa', target: 'Agenda' },
] as const

export function SupportHub({ open }: { open: (target: typeof options[number]['target']) => void }) {
  const [expanded, toggle] = useState(false)
  const [index, choose] = useState(0)
  const option = options[index]
  return <View style={styles.box}>
    <Action variant="secondary" icon={<Heart size={20} color="#054776" />} label={expanded ? 'Fechar espaço de acolhimento' : 'Espaço de acolhimento'} onPress={() => toggle(!expanded)} />
    {expanded && <>
      <Text accessibilityRole="header" style={styles.title}>O que ajudaria agora?</Text>
      <Text style={styles.text}>Escolha um caminho. Sua resposta não fica registrada.</Text>
      {options.map(({ label }, i) => <Action key={label} variant={i === index ? 'primary' : 'secondary'} label={label} onPress={() => choose(i)} />)}
      <Text accessibilityLiveRegion="polite" style={styles.text}>{option.body}</Text>
      <Action label={option.action} onPress={() => open(option.target)} />
    </>}
  </View>
}

const styles = StyleSheet.create({
  box: { gap: 10, padding: 12, backgroundColor: '#E3F6EF', borderRadius: 18 },
  title: { fontSize: 21, fontWeight: '700', color: '#054776' },
  text: { color: '#173D59', fontSize: 16, lineHeight: 24 },
})
