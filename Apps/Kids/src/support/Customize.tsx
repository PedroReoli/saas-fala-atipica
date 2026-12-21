import { useState } from 'react'
import { View, Text } from 'react-native'
import { Action, Field } from '../ui'
import { lines, empty, type Custom } from './custom'

export function Customize({ custom, save }: { custom: Custom; save: (value: Custom) => void }) {
  const [editing, edit] = useState(false)
  const [cards, setCards] = useState(custom.phrases.join('\n'))
  const [steps, setSteps] = useState(custom.tasks.join('\n'))
  const phrases = lines(cards),
    tasks = lines(steps)
  const [message, status] = useState('')
  return (
    <View style={{ gap: 10 }}>
      <Action
        variant="secondary"
        label={editing ? 'Fechar personalização' : 'Personalizar figuras e rotina'}
        onPress={() => edit(!editing)}
      />
      {editing && (
        <>
          <Text>
            Uma frase ou passo por linha, até seis linhas de 48 caracteres em cada campo. Válido nesta sessão.
            Evite dados pessoais. A voz do aparelho pode ler as frases em voz alta.
          </Text>
          <Field
            label="Frases para Quero dizer"
            multiline
            maxLength={300}
            value={cards}
            style={{ minHeight: 100 }}
            onChangeText={(text) => {
              setCards(text)
              status('')
            }}
          />
          <Field
            label="Passos da minha sequência"
            multiline
            maxLength={300}
            value={steps}
            style={{ minHeight: 100 }}
            onChangeText={(text) => {
              setSteps(text)
              status('')
            }}
          />
          {(!phrases || !tasks) && (
            <Text accessibilityRole="alert">Confira o tamanho e a quantidade de linhas.</Text>
          )}
          <Action
            label="Usar nesta sessão"
            disabled={!phrases || !tasks}
            onPress={() => {
              if (phrases && tasks) {
                save({ phrases, tasks })
                status('Personalização aplicada.')
              }
            }}
          />
          <Action
            label="Remover personalização"
            variant="secondary"
            onPress={() => {
              save(empty)
              setCards('')
              setSteps('')
              status('Personalização removida.')
            }}
          />
          {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
        </>
      )}
    </View>
  )
}
