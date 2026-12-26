import { useReducer, useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { CheckCircle, Equal, Lightbulb, Undo2, Volume2, X } from 'lucide-react-native'
import { COLORS } from '../../constants/colors'
import { Action } from '../../ui'
import type { GameProps } from '../types'
import { initial, play } from './play'
import { buildWord, rounds } from './rounds'

const ink = COLORS.BACKGROUND_BLUE

export function ClassicGame({ game, level, speak, onFinish }: GameProps) {
  const [cards] = useState(() => rounds(game, level))
  const [state, move] = useReducer(play.bind(null, cards), initial)
  const { index, hints, retry, solved, selected, correct, wrong } = state
  const card = cards[index]
  const last = index === cards.length - 1
  const complete = selected.length === card.answer.length
  const clue = hints === 2 ? card.solution : hints === 1 ? card.clue : ''
  const feedback = solved ? `Isso mesmo! ${card.explanation ?? card.solution}`
    : [retry && 'Vamos tentar de novo?', clue].filter(Boolean).join(' ')
  const spoken = [
    card.prompt,
    ...card.choices.map((choice, i) => card.word ? choice : `Opção ${i + 1}. ${choice}`),
    feedback,
  ].join(' ')
  const finish = () => onFinish(correct, wrong)

  return (
    <View style={styles.game}>
      <Text style={styles.count}>Desafio {index + 1} de {cards.length}</Text>
      <Text accessibilityRole="header" style={styles.question}>{card.prompt}</Text>
      <View style={styles.illustration}>
        {card.pictures.map((image, i) => (
          <Image key={i} source={image.imagem} resizeMode="contain" accessible
            accessibilityLabel={image.nome} style={styles.image} />
        ))}
      </View>
      {card.word && !solved && (
        <Text style={styles.word} accessibilityLiveRegion="polite">
          {buildWord(card, selected)}
        </Text>
      )}
      {feedback !== '' && (
        <View style={styles.message}>
          {solved && <CheckCircle color={ink} size={28} accessible={false} />}
          <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>
        </View>
      )}
      {!solved && (
        <>
          <View style={card.word ? styles.tiles : styles.options}>
            {card.choices.map((choice, i) => {
              const symbol = game === 'igual-diferente'
                ? i === 0 ? <Equal color={ink} /> : <X color={ink} />
                : !card.word && <Text style={styles.number}>{i + 1}</Text>
              return (
                <Action key={i} variant="secondary" label={choice} icon={symbol}
                  disabled={complete || selected.includes(i)}
                  hint={card.word ? 'Colocar esta peça' : `Opção ${i + 1}`}
                  onPress={() => move({ type: 'choose', index: i })} />
              )
            })}
          </View>
          {card.word && (
            <View style={styles.tiles}>
              <Action label="Desfazer" variant="secondary" icon={<Undo2 color={ink} size={20} />}
                disabled={!selected.length} onPress={() => move({ type: 'undo' })} />
              <Action label="Conferir" onPress={() => move({ type: 'check' })} disabled={!complete} />
            </View>
          )}
        </>
      )}
      {solved && (
        <>
          {!last && <Action label="Próximo" onPress={() => move({ type: 'next' })} />}
          <Action label="Concluir" variant={last ? 'primary' : 'secondary'} onPress={finish} />
        </>
      )}
      <View style={styles.tiles}>
        <Action label="Ouvir" variant="secondary" icon={<Volume2 color={ink} size={22} />}
          hint={solved ? 'Ouvir a resposta' : 'Repetir a instrução e as opções'}
          onPress={() => speak(solved ? feedback : spoken)} />
        {!solved && hints < 2 && (
          <Action label={hints ? 'Mais uma dica' : 'Dica'} variant="secondary"
            icon={<Lightbulb color={ink} size={22} />} onPress={() => move({ type: 'hint' })} />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  game: { gap: 12 },
  count: { color: ink, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  question: { color: ink, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  illustration: {
    flexDirection: 'row', gap: 8, backgroundColor: COLORS.TEXT_WHITE,
    padding: 12, borderRadius: 26, alignItems: 'center',
  },
  image: { flex: 1, minWidth: 0, height: 165 },
  options: { gap: 10 },
  number: { color: ink, fontWeight: '800', textAlign: 'center', fontSize: 20,
    backgroundColor: COLORS.YELLOW, minWidth: 30, borderRadius: 15, paddingHorizontal: 5 },
  tiles: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'center', gap: 10 },
  word: { color: ink, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  message: {
    alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 18,
    backgroundColor: '#E4F5EB', flexDirection: 'row',
  },
  feedback: { color: ink, fontSize: 20, flexShrink: 1, fontWeight: '700', textAlign: 'center' },
})
