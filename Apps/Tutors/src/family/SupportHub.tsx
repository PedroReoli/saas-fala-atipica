import { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import { Heart } from 'lucide-react-native'
import { reply, responses, routines } from './routines'
import { Action } from '../ui'

const options = [
  { label: 'Hoje foi difícil', body: 'Você também pode fazer uma pausa. Se quiser, anote o que foi difícil e o que trouxe conforto. Seu diário é privado.', action: 'Escrever no diário privado', target: 'Em casa' },
  { label: 'Quero uma ideia', body: 'Leia a ideia e guarde o celular. Use o idioma de casa e mantenha disponível a forma de comunicação que a criança usa. Ela não precisa repetir.', action: 'Consultar a equipe', target: 'Orientações' },
  { label: 'Tenho uma preocupação', body: 'Se algo preocupa você na fala, na compreensão ou na audição, converse com a equipe de saúde sobre avaliação fonoaudiológica e auditiva. Se a criança perdeu habilidades que já usava, procure avaliação sem esperar pelos jogos ou por uma mensagem.', action: 'Ver mensagens da equipe', target: 'Mensagens' },
  { label: 'Quero lembrar uma conquista', body: 'Que momento fez vocês sorrirem? Escolha um dia e guarde esse acontecimento no seu calendário particular.', action: 'Abrir calendário de casa', target: 'Agenda' },
] as const

function RoutineIdeas() {
  const [index, select] = useState(0)
  const [response, show] = useState<typeof responses[number][0] | null>(null)
  const routine = routines[index]
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>Uma ideia sem tela</Text>
    <Text accessibilityLiveRegion="polite" style={styles.text}>{routine.title} · {routine.start}</Text>
    <Action label="Outra situação" variant="secondary" onPress={() => {
      select((index + 1) % routines.length)
      show(null)
    }} />
    <Text style={styles.text}>Como você poderia responder?</Text>
    {responses.map(([id, label]) => <Action key={id} label={label} onPress={() => show(id)}
      variant={response === id ? 'primary' : 'secondary'} />)}
    {response && <Text accessibilityLiveRegion="polite" style={styles.text}>{reply(routine, response)}</Text>}
  </View>
}

export function SupportHub({ open, hasContact }: { hasContact: boolean; open: (target: typeof options[number]['target']) => void }) {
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
      {option.target === 'Orientações' && <RoutineIdeas />}
      {(option.target !== 'Mensagens' || hasContact) &&
        <Action label={option.action} onPress={() => open(option.target)} />}
    </>}
  </View>
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 12, backgroundColor: '#FFF', borderRadius: 14 },
  box: { gap: 10, padding: 12, backgroundColor: '#E3F6EF', borderRadius: 18 },
  title: { fontSize: 21, fontWeight: '700', color: '#054776' },
  text: { color: '#173D59', fontSize: 16, lineHeight: 24 },
})
