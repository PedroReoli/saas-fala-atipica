import { Logo } from '../components/Logo'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Volume2, VolumeX } from 'lucide-react-native'
import { Action, Header, Screen } from '../ui'
import type { GameId } from '../games/types'
import { choices } from './choices'

type Props = {
  start: (game: GameId) => void
  settings: () => void
  sound: boolean
  toggle: () => void
  pending: number
  achievements: string[]
}
export function DashboardScreen({ start, settings, sound, toggle, pending, achievements }: Props) {
  return (
    <Screen>
      <Logo color="#054776" />
      <Header title="Vamos brincar?" subtitle="Escolha uma figura para começar." />
      <View style={styles.grid}>
        {(Object.keys(choices) as GameId[]).map((id) => {
          const [name, source, backgroundColor] = choices[id]
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={name}
              onPress={() => start(id)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor, borderColor: pressed ? '#054776' : backgroundColor },
              ]}
            >
              <Image source={source} resizeMode="contain" style={styles.image} accessible={false} />
              <Text style={styles.title}>{name}</Text>
            </Pressable>
          )
        })}
      </View>
      {achievements.map((text) => (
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
