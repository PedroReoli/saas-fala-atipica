import { Portrait } from '../avatar/Portrait'
import type { Look } from '../avatar/model'
import { Logo } from '../components/Logo'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Volume2, VolumeX } from 'lucide-react-native'
import { Action, Header, Screen } from '../ui'
import type { GameId } from '../games/types'
import { orderGames } from '../navigation/preferences'
import { choices } from './choices'

type Props = {
  look: Look
  open: (panel:'world'|'avatar'|'board'|'routine'|'practice')=>void
  start: (game: GameId) => void
  settings: () => void
  sound: boolean
  toggle: () => void
  calm: boolean
  suggested: GameId[]
  pending: number
  achievements: string[]
}
export function DashboardScreen({ look, open, start, settings, sound, toggle, pending, achievements, calm, suggested }: Props) {
  return (
    <Screen>
      <Logo color="#054776" />
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12}}>
        <Pressable accessibilityRole="button" accessibilityLabel="Meu avatar" onPress={()=>open('avatar')}>
          <Portrait size={88} {...{look,calm}}/>
          <Text style={styles.title}>Meu avatar</Text>
        </Pressable>
        <View style={{flexShrink:1,gap:8}}>
          <Action label="Quero dizer" variant="secondary" onPress={()=>open('board')}/>
          <Action label="Mapa de aventuras" variant="secondary" onPress={()=>open('world')}/>
          <Action label="Minha rotina"  variant="secondary" onPress={()=>open('routine')}/>
        </View>
      </View>
      <Action label="Minhas atividades" variant="secondary" onPress={()=>open('practice')}/>
      <Header title="Vamos brincar?" subtitle="Escolha uma figura para começar." />
      <View style={styles.grid}>
        {orderGames(Object.keys(choices) as GameId[], suggested).map((id) => {
          const [name, source, backgroundColor] = choices[id]
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={suggested.includes(id) ? undefined : name}
              onPress={() => start(id)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: calm ? '#fff' : backgroundColor, borderColor: pressed ? '#054776' : calm ? '#dce5ee' : backgroundColor },
              ]}
            >
              {suggested.includes(id) && <Text style={styles.note}>Sugestão da equipe</Text>}
              <Image source={source} resizeMode="contain" style={styles.image} accessible={false} />
              <Text style={styles.title}>{name}</Text>
            </Pressable>
          )
        })}
      </View>
      {!calm && achievements.map((text) => (
        <Text style={styles.title} key={text}>
          ★ {text}
        </Text>
      ))}
      <Action
        variant="secondary"
        label={sound ? 'Desligar som' : 'Ligar som'}
        onPress={toggle}
        icon={sound ? <Volume2 color="#054776" /> : <VolumeX color="#054776" />}
      />
      <Action variant="secondary" label="Área do responsável" onPress={settings} />
      {pending > 0 && (
        <Text accessibilityLiveRegion="polite" style={styles.note}>
          Rodadas salvas neste aparelho para enviar depois: {pending}
        </Text>
      )}
    </Screen>
  )
}
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: {
    width: '48%',
    minHeight: 142,
    borderRadius: 24,
    borderWidth: 3,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  image: { width: '100%', height: 86, borderRadius: 12 },
  title: { fontSize: 18, fontWeight: '800', color: '#054776', textAlign: 'center' },
  note: { fontSize: 16, color: '#3c3c3c', textAlign: 'center' },
})
