import { useState } from 'react'
import { Image, Text, View } from 'react-native'
import { Action, Header, Screen } from '../ui'
import { choices } from '../screens/choices'
import { clues } from './clues'

const images = {
  Gato: choices.adivinha[1],
  Bola: choices['igual-diferente'][1],
  Livro: choices.palavras[1],
  Uva: choices['cesto-das-coisas'][1],
  Flor: choices['antes-e-depois'][1],
}

export function Trail({ back, complete }: { back: () => void; complete: () => void }) {
  const [step, go] = useState(0)
  const [picked, choose] = useState('')
  const clue = clues[step]
  const match = picked === clue.answer
  const final = step === clues.length - 1
  return (
    <Screen>
      <Header title="Trilha das pistas" subtitle={'Pista ' + (step + 1) + ' de ' + clues.length} onBack={back} />
      <Text accessibilityLiveRegion="polite" style={{fontSize:23, color:'#054776', textAlign:'center', fontWeight:'700'}}>
        {clue.prompt}
      </Text>
      {clue.options.map(name => (
        <View key={name} style={{flexDirection:'row', alignItems:'center', gap:16}}>
          <Image source={images[name]} accessible={false} resizeMode="contain" style={{width:72,height:72}} />
          <View style={{flex:1}}>
            <Action label={name} variant={picked === name ? 'primary' : 'secondary'} onPress={() => {
              if (match) return
              choose(name)
              if (name === clue.answer && final) complete()
            }} disabled={match && name !== picked} />
          </View>
        </View>
      ))}
      {!!picked && <Text accessibilityLiveRegion="polite" style={{fontSize:19,textAlign:'center'}}>
        {match ? final ? 'Você completou a trilha!' : 'Encontrou!' : 'Vamos procurar outra figura?'}
      </Text>}
      {match && <Action label={final ? 'Voltar ao mapa' : 'Próxima pista'}
        onPress={() => { if (final) back(); else { choose(''); go(step + 1) } }} />}
    </Screen>
  )
}
