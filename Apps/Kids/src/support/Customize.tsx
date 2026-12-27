import { useState } from 'react'
import { View, Text } from 'react-native'
import { Action, Field } from '../ui'
import { lines, empty, example, illustrate, type Custom, type Page } from './custom'
import { PicturePicker } from './PicturePicker'

const join = (pages: Page[]) => pages.map(row => row.text).join('\n')

export function Customize({ custom, save }: { custom: Custom; save: (value: Custom) => void }) {
  const [editing, edit] = useState(false)
  const [draft, setDraft] = useState(custom)
  const [cards, setCards] = useState(join(custom.phrases))
  const [story, setStory] = useState(join(custom.story))
  const [steps, setSteps] = useState(custom.tasks.join('\n'))
  const [message, status] = useState('')
  const phrases = lines(cards), tasks = lines(steps), pages = lines(story)
  function change(patch: Partial<Custom>) {
    setDraft({ ...draft, ...patch })
    status('')
  }
  function reset(value: Custom) {
    setDraft(value)
    setCards(join(value.phrases))
    setStory(join(value.story))
    setSteps(value.tasks.join('\n'))
    status('')
  }
  return (
    <View style={{ gap: 10 }}>
      <Action
        variant="secondary"
        label={editing ? 'Fechar personalização' : 'Personalizar figuras e rotina'}
        onPress={() => { reset(custom); edit(!editing) }}
      />
      {editing && (
        <>
          <Text>
            Até seis linhas de 48 caracteres por campo. Válido nesta sessão.
            Evite dados pessoais. A voz do aparelho pode ler as frases e a história em voz alta.
          </Text>
          <Action variant="secondary" label={draft.large ? 'Cartões grandes · voltar a duas colunas' : 'Ampliar cartões da prancha'}
            onPress={() => change({large: !draft.large})} />
          <Action variant="secondary" label={draft.manualVoice ? 'Voz sob demanda · voltar à leitura automática' : 'Ler a prancha só ao pedir'}
            onPress={() => change({manualVoice: !draft.manualVoice})} />
          <Field label="Frases para Quero dizer" multiline maxLength={300} value={cards}
            style={{ minHeight: 100 }} onChangeText={text => { setCards(text); status('') }} />
          <Text>Escolha duas figuras diferentes para liberar a brincadeira Ache a figura em Minha rotina.</Text>
          {phrases && <PicturePicker pages={illustrate(phrases, draft.phrases)} change={phrases => change({phrases})} />}
          <Field label="Passos da minha sequência" multiline maxLength={300} value={steps}
            style={{ minHeight: 100 }} onChangeText={text => { setSteps(text); status('') }} />
          <Text>Conte uma situação do dia a dia. Use uma página por linha e inclua escolhas e pausas.</Text>
          {!story && <Action label="Experimentar história de uma visita" variant="secondary"
            onPress={() => { setStory(join(example)); change({story: example}) }} />}
          <Field label="Páginas da minha história" multiline maxLength={300} value={story}
            style={{ minHeight: 100 }} onChangeText={text => { setStory(text); status('') }} />
          {pages && <PicturePicker pages={illustrate(pages, draft.story)} change={story => change({story})} />}
          {(!phrases || !tasks || !pages) && (
            <Text accessibilityRole="alert">Confira o tamanho e a quantidade de linhas.</Text>
          )}
          <Action
            label="Usar nesta sessão"
            disabled={!phrases || !tasks || !pages}
            onPress={() => {
              if (phrases && tasks && pages) {
                save({ ...draft, tasks, phrases: illustrate(phrases, draft.phrases), story: illustrate(pages, draft.story) })
                status('Personalização aplicada.')
              }
            }}
          />
          <Action label="Remover personalização" variant="secondary" onPress={() => {
            save(empty)
            reset(empty)
            status('Personalização removida.')
          }} />
          {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
        </>
      )}
    </View>
  )
}
