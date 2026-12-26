import { useState } from 'react'
import { Image, Text, View } from 'react-native'
import { Action, Header, Screen } from '../ui'
import { pictograms } from '../assets/pictograms'
import { clues } from './clues'

const images = {
  Gato: pictograms.gato,
  Bola: pictograms.bola,
  Livro: pictograms.livro,
  Uva: pictograms.uva,
  Flor: pictograms.flor,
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
