import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import * as Speech from 'expo-speech'
import {
  MessageCircle,
  Star,
  Smile,
  Music,
  Sun,
  Flower,
  Check,
  X,
  GlassWater,
  HandHelping,
  Pause,
  Toilet,
  Utensils,
  Heart,
  ArrowRight,
  Volume2,
  Droplets,
  SoapDispenserDroplet,
  Hand,
  Waves,
  Wind,
  Blocks,
  Puzzle,
  Box,
  Sofa,
  Shirt,
  Brush,
  Book,
  Moon,
} from 'lucide-react-native'
import { Action, Header, Screen } from '../ui'
import { routines, step } from './rules'

const icons = [
  [Droplets, SoapDispenserDroplet, Hand, Waves, Wind],
  [Blocks, Puzzle, Box, Sofa],
  [Shirt, Brush, Book, Moon],
]
const symbols = [MessageCircle, Star, Smile, Music, Sun, Flower]
const baseCards = [
  ['Sim', Check],
  ['Não', X],
  ['Quero água', GlassWater],
  ['Preciso de ajuda', HandHelping],
  ['Quero uma pausa', Pause],
  ['Quero ir ao banheiro', Toilet],
  ['Estou com fome', Utensils],
  ['Quero carinho', Heart],
] as const
const ink = '#054776'
type Props = { back: () => void; sound: boolean; slow: boolean; calm: boolean }
export function Board({ back, sound, slow, calm, phrases }: Props & { phrases: string[] }) {
  const cards = [...baseCards, ...phrases.map((line, i) => [line, symbols[i]] as const)]
  const [selected, choose] = useState<number>()
  const [error, notify] = useState(false)
  const serial = useRef(0)
  useEffect(
    () => () => {
      serial.current++
      void Speech.stop().catch(() => notify(true))
    },
    [],
  )
  const phrase = selected === undefined ? undefined : cards[selected][0]
  function say(text: string) {
    const id = ++serial.current
    notify(false)
    const failed = () => {
      if (id === serial.current) notify(true)
    }
    Speech.stop()
      .then(() => {
        if (id === serial.current)
          Speech.speak(text, { language: 'pt-BR', rate: slow ? 0.65 : 0.85, onError: failed })
      })
      .catch(failed)
  }
  return (
    <Screen>
      <Header title="Quero dizer" onBack={back} />
      <Text
        accessibilityLiveRegion="polite"
        style={{ fontSize: 28, fontWeight: '800', color: ink, textAlign: 'center' }}
      >
        {phrase ?? 'Escolha uma figura'}
      </Text>
      {sound && phrase && (
        <Action label="Falar de novo" icon={<Volume2 color="white" />} onPress={() => say(phrase)} />
      )}
      {(!sound || error) && (
        <Text>{error ? 'Voz indisponível.' : 'Som desligado.'} Mostre a figura para alguém.</Text>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {cards.map(([text, Icon], i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={text}
            accessibilityState={{ selected: i === selected }}
            onPress={() => {
              choose(i)
              if (sound) say(text)
            }}
            style={{
              width: '47%',
              minHeight: 108,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: 6,
              borderRadius: 20,
              borderWidth: 3,
              borderColor: i === selected ? ink : '#e2edf6',
              backgroundColor: calm ? 'white' : ['#daf5da', '#ffe7ee', '#dff3ff', '#fff2bc'][i % 4],
            }}
          >
            <Icon size={42} color={ink} />
            <Text style={{ fontSize: 18, fontWeight: '700', textAlign: 'center', color: ink }}>{text}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  )
}

export function Routine({ back, custom }: Pick<Props, 'back'> & { custom: string[] }) {
  const all = custom.length ? [...routines, ['Minha sequência', ...custom]] : routines
  const [index, select] = useState<number>()
  const [current, set] = useState(0)
  if (index === undefined)
    return (
      <Screen>
        <Header title="Minha rotina" onBack={back} />
        {all.map(([name], i) => {
          const Icon = (icons[i] ?? symbols)[0]
          return (
            <Action
              label={name}
              key={name}
              variant="secondary"
              icon={<Icon color={ink} />}
              onPress={() => {
                select(i)
                set(0)
              }}
            />
          )
        })}
      </Screen>
    )
  const [name, ...tasks] = all[index]
  const Icon = (icons[index] ?? symbols)[current] ?? Check
  const done = current === tasks.length
  return (
    <Screen>
      <Header title={name} onBack={() => select(undefined)} />
      <View style={{ alignItems: 'center', gap: 16 }}>
        <Icon color={ink} size={104} />
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontSize: 26, color: ink, fontWeight: '800', textAlign: 'center' }}
        >
          {done ? 'Tudo pronto!' : tasks[current]}
        </Text>
        <Text style={{ fontSize: 18 }}>
          {current} de {tasks.length} passos completos
        </Text>
        {tasks[current + 1] && (
          <Text style={{ fontSize: 18 }}>Depois, {tasks[current + 1].toLowerCase()}</Text>
        )}
      </View>
      {done ? (
        <Action label="Terminar" onPress={back} />
      ) : (
        <Action
          label="Já fiz"
          icon={<ArrowRight color="white" />}
          onPress={() => set(step(current, tasks.length, 1))}
        />
      )}
      <Action
        label="Passo anterior"
        variant="secondary"
        disabled={!current}
        onPress={() => set(step(current, tasks.length, -1))}
      />
    </Screen>
  )
}
