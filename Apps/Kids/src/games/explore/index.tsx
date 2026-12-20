import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Hand, Lightbulb, ShoppingBasket, Volume2 } from 'lucide-react-native'
import { Action } from '../../ui'
import type { GameProps } from '../types'
import { Figure } from './Picture'
import { arrows, challenges, initial, instructions, isExploration, move, step } from './rules'
import type { Challenge, Move, Picture, State } from './rules'

const ink = '#054776'
const directions = { Cima: ArrowUp, Esquerda: ArrowLeft, Direita: ArrowRight, Baixo: ArrowDown }
type BoardProps = { card: Challenge; state: State; act: (action: Move) => void }

function Tile({ name, act }: { name: Picture; act: BoardProps['act'] }) {
  const [focus, setFocus] = useState(false)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name}
      onPress={() => act(name)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      style={({ pressed }) => [s.tile, (pressed || focus) && s.focus]}>
      <Figure name={name} />
      <Text style={s.label}>{name}</Text>
    </Pressable>
  )
}

function position(index: number, size: number) {
  return 'linha ' + (Math.floor(index / size) + 1) + ', coluna ' + (index % size + 1)
}

function mapLabel(card: Extract<Challenge, { mode: 'map' }>, state: State) {
  return 'Pássaro na ' + position(state.position, card.size) + '. Ninho na ' + position(card.goal, card.size) + '.'
}

function MapBoard({ card, state, act }: BoardProps & { card: Extract<Challenge, { mode: 'map' }> }) {
  const { size, goal } = card
  return <>
    <View style={s.map} accessible accessibilityLabel={mapLabel(card, state)} accessibilityLiveRegion="polite">
      {Array.from({ length: size }, (_, row) => (
        <View style={s.mapRow} key={row}>
          {Array.from({ length: size }, (_, col) => {
            const index = row * size + col
            return <View key={index} style={[s.cell, index === goal && s.goal]}>
              {index === state.position ? <Figure name="pássaro" size={44} /> :
                index === goal ? <Figure name="ninho" size={44} /> : <View style={s.dot} />}
            </View>
          })}
        </View>
      ))}
    </View>
    {!state.solved && <View style={s.row}>
      {arrows.map(direction => {
        const Icon = directions[direction]
        return <View key={direction} style={s.arrow}>
          <Action label={direction} variant="secondary" onPress={() => act(direction)}
            icon={<Icon color={ink} size={21} />} disabled={step(state.position, size, direction) === state.position} />
        </View>
      })}
    </View>}
  </>
}

function Board({ card, state, act }: BoardProps) {
  if (card.mode === 'map') return <MapBoard {...{ card, state, act }} />
  const { solved, selected, beats } = state
  const sequence = card.mode === 'story' ? [...card.story.slice(0, card.placed), ...selected] : selected
  return <>
    {(card.mode === 'beats' || card.mode === 'rhyme') && <View style={s.hero} accessible accessibilityLabel={card.word}>
      <Figure name={card.word} size={108} />
      <Text style={s.title}>{card.word}</Text>
    </View>}
    {card.mode === 'beats' ? <>
      <View style={s.row} accessible accessibilityLiveRegion="polite" accessibilityLabel={beats + ' batidas'}>
        {Array.from({ length: 5 }, (_, i) => (
          <View key={i} style={[s.beat, i < beats && s.goal]}>
            <Text style={s.label}>{i < beats ? i + 1 : '·'}</Text>
          </View>
        ))}
      </View>
      {!solved && <>
        <Action label="Bater" icon={<Hand color="#fff" />} disabled={beats === 5} onPress={() => act('Bater')} />
        <View style={s.row}>
          <Action label="Desfazer" variant="secondary" disabled={!beats} onPress={() => act('Desfazer')} />
          <Action label="Conferir" disabled={!beats} onPress={() => act('Conferir')} />
        </View>
      </>}
    </> : <>
      {card.mode === 'rhyme' ? solved && <View style={s.hero} accessible accessibilityLabel={card.match}>
        <Figure name={card.match} /><Text style={s.title}>{card.match}</Text>
      </View> : <View style={[s.row, s.tray]} accessible accessibilityLiveRegion="polite"
        accessibilityLabel={(card.mode === 'basket' ? 'No cesto. ' : 'Na história. ') + sequence.join(', ')}>
        {card.mode === 'basket' && <ShoppingBasket color={ink} size={36} />}
        {sequence.map((name, i) => <View key={name} style={s.piece}>
          <Figure name={name} size={48} />
          <Text style={s.label}>{card.mode === 'story' ? i + 1 + '. ' : ''}{name}</Text>
        </View>)}
        {!solved && <Text style={s.label}>{card.mode === 'story' ? (sequence.length + 1) + '. ?' :
          sequence.length + ' de ' + card.targets.length}</Text>}
      </View>}
      {!solved && <View style={s.row}>
        {card.options.filter(name => !selected.includes(name)).map(name => <Tile key={name} {...{ name, act }} />)}
      </View>}
    </>}
  </>
}

export function ExploreGame({ game, level, speak, onFinish }: GameProps) {
  const [cards] = useState(() => {
    if (!isExploration(game)) throw Error('Jogo desconhecido.')
    return challenges(game, level)
  })
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [help, setHelp] = useState(0)
  const card = cards[index]
  const [state, update] = useState(() => initial(card))
  const { task, clue, answer } = instructions(card, state)
  const hint = state.solved || !help ? '' : help === 1 ? clue : answer
  const spoken = [task, card.mode === 'map' ? mapLabel(card, state) :
    card.mode === 'beats' ? state.beats + ' batidas.' :
      card.options.filter(name => !state.selected.includes(name)).join('. '), state.feedback, hint].join(' ')
  const last = index + 1 === cards.length
  function act(action: Move) {
    const next = move(card, state, action)
    if (next === state) return
    update(next)
    if (next.solved || next.selected.length > state.selected.length) setHelp(0)
    if (next.feedback) speak(next.feedback)
    else if (card.mode === 'map') speak(mapLabel(card, next))
    else if (card.mode === 'beats') speak(String(next.beats))
  }
  function advance() {
    if (!state.solved) return
    const errors = wrong + Number(state.missed)
    if (last) return onFinish(cards.length - errors, errors)
    setWrong(errors)
    setIndex(index + 1)
    update(initial(cards[index + 1]))
    setHelp(0)
  }
  return (
    <View style={s.panel}>
      <Text style={s.label}>Desafio {index + 1} de {cards.length}</Text>
      <Text style={s.title} accessibilityRole="header">{task}</Text>
      <View style={s.row}>
        <Action label="Ouvir" variant="secondary" icon={<Volume2 color={ink} />} onPress={() => speak(spoken)} />
        {!state.solved && help < 2 && <Action label={help ? 'Mais ajuda' : 'Dica'} variant="secondary"
          icon={<Lightbulb color={ink} />} onPress={() => { setHelp(help + 1); speak(help ? answer : clue) }} />}
      </View>
      {!!hint && <Text style={[s.label, s.hint]} accessibilityLiveRegion="polite">{hint}</Text>}
      {!!state.feedback && <Text style={[s.label, s.feedback]} accessibilityLiveRegion="polite">{state.feedback}</Text>}
      <Board {...{ card, state, act }} />
      {state.solved && <Action label={last ? 'Concluir' : 'Próximo desafio'} onPress={advance} />}
    </View>
  )
}

const s = StyleSheet.create({
  panel: { gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { textAlign: 'center', color: ink, fontSize: 18, fontWeight: '700' },
  title: { textAlign: 'center', color: ink, fontSize: 23, fontWeight: '800' },
  hero: { backgroundColor: 'white', borderRadius: 24, alignItems: 'center', padding: 8, gap: 4 },
  tile: { alignItems: 'center', backgroundColor: 'white', borderRadius: 18, padding: 7, gap: 4,
    minWidth: 106, maxWidth: '48%', flexGrow: 1, borderWidth: 3, borderColor: '#7CA1B7' },
  focus: { borderColor: ink, backgroundColor: '#FFE89C' },
  beat: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  hint: { backgroundColor: '#FFF0BD', borderRadius: 16, padding: 10 },
  feedback: { backgroundColor: '#DBF4EA', borderRadius: 16, padding: 10 },
  tray: { backgroundColor: '#DFECFF', padding: 8, borderRadius: 18, minHeight: 80 },
  piece: { alignItems: 'center', maxWidth: '46%' },
  map: { alignSelf: 'center', width: '100%', maxWidth: 310, gap: 4 },
  mapRow: { flexDirection: 'row', gap: 4 },
  cell: { flex: 1, aspectRatio: 1, backgroundColor: 'white', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#7792A2' },
  goal: { backgroundColor: '#FBC02D' },
  arrow: { flexGrow: 1, flexBasis: 146, maxWidth: 240 },
})
