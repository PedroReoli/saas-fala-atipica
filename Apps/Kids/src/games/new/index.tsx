import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { CheckCircle, Lightbulb, Volume2 } from 'lucide-react-native'
import { Action } from '../../ui'
import type { GameProps } from '../types'
import { cards, scenes } from './assets'
import { flip, makeSentence, pairHint, place, startMemory } from './rules'
import { ink, styles } from './styles'

type HelpProps = {
  repeat: () => void
  hint?: () => void
  more: boolean
}

function Help({ repeat, hint, more }: HelpProps) {
  return (
    <View style={styles.grid}>
      <Action variant="secondary" label="Ouvir" onPress={repeat} icon={<Volume2 color={ink} />} />
      {hint && <Action variant="secondary" label={more ? 'Mais ajuda' : 'Dica'}
        onPress={hint} icon={<Lightbulb color={ink} />} />}
    </View>
  )
}

function MemoryGame({ level, speak, onFinish }: GameProps) {
  const [round, setRound] = useState(() => startMemory(level))
  const [help, setHelp] = useState(0)
  const [focus, setFocus] = useState<number>()
  const { open, found, deck, wrong } = round
  const mismatch = open.length === 2
  const complete = found.length === deck.length
  const suggestion = pairHint(round)
  const count = found.length / 2
  const instruction = 'Toque nas cartas e encontre os pares.'
  const cue = complete ? 'Você encontrou todos os pares!'
    : mismatch ? 'São diferentes. Vamos lembrar onde estão?'
    : help === 2 ? 'Junte as cartas ' + (suggestion[0] + 1) + ' e ' + (suggestion[1] + 1) + '.'
    : help === 1 ? 'Procure ' + deck[suggestion[0]] + '.'
    : open.length ? 'Onde está a outra figura igual?'
    : count ? 'Isso! Você achou um par.' : instruction

  function turn(index: number) {
    speak(deck[index])
    const next = flip(round, index)
    if (next === round) return
    setRound(next)
    if (!next.open.length || next.open.length === 2) setHelp(0)
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.instruction} accessibilityLiveRegion="polite">{cue}</Text>
      <Text style={styles.message}>Pares encontrados · {count} de {deck.length / 2}</Text>
      <View style={styles.grid}>
        {deck.map((word, index) => {
          const paired = found.includes(index)
          const faceUp = paired || open.includes(index)
          const highlighted = help === 2 && suggestion.includes(index)
          const blocked = mismatch && !faceUp
          const label = ['Carta ' + (index + 1), faceUp && word, paired && 'Par encontrado', highlighted && 'Dica']
            .filter(Boolean).join('. ')
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint={faceUp ? 'Ouvir novamente' : 'Virar a carta'}
              accessibilityState={{ disabled: blocked, selected: faceUp }}
              disabled={blocked}
              onFocus={() => setFocus(index)}
              onBlur={() => setFocus(undefined)}
              onPress={() => turn(index)}
              style={({ pressed }) => [
                styles.tile, deck.length > 4 && styles.compact, paired && styles.found,
                highlighted && styles.hint, (pressed || focus === index) && styles.active,
              ]}
            >
              {faceUp ? (
                <>
                  <Image source={cards[word]} style={styles.face} resizeMode="contain" />
                  <Text style={styles.message}>{word}</Text>
                  {paired && <View style={styles.foundMark}><CheckCircle color={ink} size={20} /></View>}
                </>
              ) : (
                <>
                  {highlighted ? <Lightbulb color={ink} /> : <Volume2 color={ink} />}
                  <Text style={styles.number}>{index + 1}</Text>
                </>
              )}
            </Pressable>
          )
        })}
      </View>
      {complete ? <Action label="Concluir" onPress={() => onFinish(count - wrong, wrong)} />
        : mismatch ? <Action label="Tentar outro par" onPress={() => setRound({ ...round, open: [] })} />
        : <Help more={help === 1} hint={help < 2 ? () => setHelp(help + 1) : undefined}
            repeat={() => speak(open.length && !help ? deck[open[0]] : cue)} />}
    </View>
  )
}

function SentenceGame({ level, speak, onFinish }: GameProps) {
  const [round, setRound] = useState(() => makeSentence(level))
  const [help, setHelp] = useState(0)
  const { scene, blocks, order, next, retrying, wrong } = round
  const complete = next === blocks.length
  const picture = scenes[scene]
  const phrase = blocks.join(' ') + '.'
  const cue = complete ? 'Você montou a frase!'
    : help === 2 ? 'Agora toque em “' + blocks[next] + '”.'
    : help === 1 ? 'Começa com a letra ' + blocks[next][0].toUpperCase() + '.'
    : retrying ? 'Tente outro bloco. A figura pode ajudar.'
    : next ? 'Muito bem! O que vem depois?' : 'Toque nos blocos para contar o que vê.'

  function select(index: number) {
    const result = place(round, index)
    if (result.next !== next) setHelp(0)
    setRound(result)
    speak(result.next === blocks.length ? phrase : blocks[index])
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.instruction} accessibilityLiveRegion="polite">{cue}</Text>
      {!!picture.context && <Text style={styles.message}>{picture.context}</Text>}
      <Image source={picture.source} style={styles.scene} resizeMode="contain" accessible accessibilityLabel={picture.description} />
      <View style={styles.sentence}>
        <Text style={styles.number} accessibilityLiveRegion="polite">
          {complete ? phrase : [...blocks.slice(0, next), '…'].join(' ')}
        </Text>
      </View>
      {!complete && (
        <View style={styles.grid}>
          {order.filter(index => index >= next).map(index => (
            <View style={styles.block} key={index}>
              <Action label={blocks[index]} onPress={() => select(index)}
                variant={help === 2 && index === next ? 'primary' : 'secondary'} />
            </View>
          ))}
        </View>
      )}
      <Help repeat={() => speak(phrase)} more={help === 1}
        hint={!complete && help < 2 ? () => setHelp(help + 1) : undefined} />
      {complete && <Action label="Concluir" onPress={() => onFinish(next - wrong, wrong)} />}
    </View>
  )
}

export function NewGame(props: GameProps) {
  return props.game === 'memoria-auditiva'
    ? <MemoryGame key={props.level} {...props} />
    : <SentenceGame key={props.level} {...props} />
}
