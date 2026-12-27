import { PictureTile } from './PictureTile'
import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { BookOpen } from 'lucide-react-native'
import { pictograms } from '../assets/pictograms'
import { Action, Header, Screen } from '../ui'
import { pictureName, type Page, type Picture } from './custom'
import { useVoice } from './useVoice'

type Props = { sound: boolean; slow: boolean; back: () => void }

export function Story({ pages, sound, slow, back }: Props & { pages: Page[] }) {
  const [position, move] = useState(0)
  const { say, stop, error } = useVoice(sound, slow)
  const { picture, text } = pages[position]
  const last = position === pages.length - 1
  function turn(next: number) {
    stop()
    move(next)
  }
  return <Screen>
    <Header title="Minha história" onBack={back} />
    <View style={styles.panel}>
      <Text style={styles.count}>Página {position + 1} de {pages.length}</Text>
      {picture
        ? <Image source={pictograms[picture]} style={styles.image} accessible accessibilityLabel={pictureName(picture)} />
        : <BookOpen size={92} color="#054776" />}
      <Text style={styles.prompt} accessibilityLiveRegion="polite">{text}</Text>
    </View>
    {sound && <Action variant="secondary" label="Ouvir página" onPress={() => say(text)} />}
    {error && <Text accessibilityRole="alert">Voz indisponível. Leiam juntos.</Text>}
    <Action label={last ? 'Terminar história' : 'Próxima página'} onPress={last ? back : () => turn(position + 1)} />
    {position > 0 && <Action variant="secondary" label="Página anterior" onPress={() => turn(position - 1)} />}
  </Screen>
}

export function FindPicture({ words, sound, slow, back, large }: Props & { words: Picture[]; large: boolean }) {
  const [index, select] = useState(() => Math.floor(Math.random() * words.length))
  const [choice, choose] = useState<Picture>()
  const { say, stop, error } = useVoice(sound, slow)
  const target = words[index]
  const prompt = 'Onde está? ' + pictureName(target)
  return <Screen>
    <Header title="Ache a figura" onBack={back} />
    <Text style={styles.prompt} accessibilityLiveRegion="polite">{prompt}</Text>
    {sound && <Action label="Ouvir a palavra" variant="secondary" onPress={() => say(pictureName(target))} />}
    {error && <Text accessibilityRole="alert">Voz indisponível. Escolham juntos.</Text>}
    <View style={styles.grid}>
      {words.map(word => (
        <PictureTile key={word} picture={word} selected={choice === word} large={large} choose={() => choose(word)} />
      ))}
    </View>
    {choice && <Text style={styles.prompt} accessibilityLiveRegion="polite">
      {choice === target ? 'Você encontrou!' : 'Você mostrou ' + pictureName(choice) + '. Vamos procurar juntos?'}
    </Text>}
    <Action label="Outra palavra" onPress={() => {
      stop()
      choose(undefined)
      select((index + 1) % words.length)
    }} />
  </Screen>
}

const styles = StyleSheet.create({
  panel: { gap: 18, alignItems: 'center', padding: 16, borderRadius: 24, backgroundColor: '#fff' },
  grid: { gap: 10, flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'center' },
  image: { width: 150, height: 150 },
  count: { fontSize: 18, color: '#054776' },
  prompt: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: '#054776', textAlign: 'center' },
})
