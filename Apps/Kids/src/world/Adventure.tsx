import { Trail } from './Trail'
import { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { Mountain, Palmtree, Trees, TrainFront, Apple } from 'lucide-react-native'
import { Action, Screen, Header } from '../ui'
import type { Look } from '../avatar/model'
import { Scene } from './Scene'
import { islands, decor, skies } from './story'

type Place = { sky: number; prop: number }
export const landscape: Place[] = islands.map((_, i) => ({ sky: i % skies.length, prop: i < 3 ? i : 3 }))
type Props = {
  award: (id:string) => void
  look: Look
  calm: boolean
  back: () => void
  places: Place[]
  update: (places: Place[]) => void
}
export function Adventure({ award, look, calm, back, places, update }: Props) {
  const [trail, showTrail] = useState(false)
  const [index, go] = useState<number>()
  const [branch, choose] = useState<number>()
  const [ending, end] = useState<number>()
  const [editing, edit] = useState(false)
  const [paused, pause] = useState(false)
  const rewind = () => {
    choose(undefined)
    end(undefined)
    edit(false)
  }
  const exit = () => {
    rewind()
    go(undefined)
  }
  if (trail) return <Trail back={() => showTrail(false)} complete={() => award("trail")} />
  if (index === undefined)
    return (
      <Screen>
        <Header
          title="Mapa de aventuras"
          subtitle="Escolha um lugar. Cada caminho tem uma história."
          onBack={back}
        />
        <Action label="Trilha das pistas" onPress={() => showTrail(true)} />
        <View style={{ gap: 30, padding: 14, borderRadius: 22, backgroundColor: calm ? '#fff' : '#dff6ff' }}>
          {!calm && (
            <Svg
              width="100%"
              height="100%"
              style={{ position: 'absolute', top: 0, left: 0 }}
              viewBox="0 0 280 260"
              preserveAspectRatio="none"
            >
              <Path
                d="M43 36C6 90 265 40 231 132S18 135 52 228"
                stroke="#32769d"
                strokeDasharray="5 7"
                fill="none"
                strokeWidth="3"
              />
              <Circle cx="24" cy="124" r="8" fill="#fff" />
              <Circle cx="253" cy="210" r="13" fill="#fff" />
            </Svg>
          )}
          {islands.map(({ name }, i) => {
            const Icon = [Trees, Palmtree, Mountain, TrainFront, Apple][i]
            return (
              <View
                key={name}
                style={{
                  alignSelf: i % 2 === 1 ? 'flex-end' : 'flex-start',
                  maxWidth: '100%',
                  backgroundColor: 'white',
                  borderRadius: 22,
                  padding: 5,
                }}
              >
                <Action
                  label={name}
                  icon={<Icon color="#054776" />}
                  variant="secondary"
                  onPress={() => go(i)}
                />
              </View>
            )
          })}
        </View>
      </Screen>
    )
  const story = islands[index]
  const choice = branch === undefined ? undefined : story.choices[branch]
  const done = ending !== undefined && choice !== undefined
  const place = places[index]
  function change(key: keyof Place, value: number) {
    update(places.map((current, i) => (i === index ? { ...current, [key]: value } : current)))
  }
  if (paused)
    return (
      <Screen>
        <Header title="Uma pausa" subtitle="Continue quando quiser." />
        <Action label="Continuar história" onPress={() => pause(false)} />
        <Action label="Voltar ao início" variant="secondary" onPress={back} />
      </Screen>
    )
  return (
    <Screen>
      <Header title={story.name} onBack={() => (editing ? edit(false) : exit())} />
      <Action label="Pausar" variant="secondary" onPress={() => pause(true)} />
      <Scene {...place} {...{ look, calm, done }} island={index} />
      {editing ? (
        <>
          {(
            [
              ['sky', 'Luz', skies],
              ['prop', 'Enfeite', decor],
            ] as const
          ).map(([key, title, items]) => (
            <View key={key} style={{ gap: 8 }}>
              <Text style={s.text}>{title}</Text>
              {items.map((title, i) => (
                <Action
                  key={title}
                  label={title + (i === place[key] ? ' ✓' : '')}
                  variant={i === place[key] ? 'primary' : 'secondary'}
                  onPress={() => change(key, i)}
                />
              ))}
            </View>
          ))}
          <Action label="Pronto" onPress={() => edit(false)} />
        </>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={s.text}>
            {done ? choice.endings[ending][1] : (choice?.line ?? story.prompt)}
          </Text>
          {done ? (
            <>
              <Text style={s.text}>Vamos recontar?</Text>
              <Text style={{fontSize:18, textAlign:'center'}}>Primeiro escolhi “{choice.action}”. Depois, “{choice.endings[ending][0]}”. Mostre com gestos ou invente outro final.</Text>
              <Action label="Outra história" onPress={exit} />
              <Action label="Contar de novo" variant="secondary" onPress={rewind} />
            </>
          ) : choice ? (
            choice.endings.map(([label], i) => <Action key={label} label={label} onPress={() => { end(i); award("story-" + index) }} />)
          ) : (
            story.choices.map(({ action }, i) => (
              <Action key={action} label={action} onPress={() => choose(i)} />
            ))
          )}
          {choice && (
            <Action
              label="Escolher de novo"
              variant="secondary"
              onPress={() => (done ? end(undefined) : rewind())}
            />
          )}
          {!calm && <Action label="Mudar cenário" variant="secondary" onPress={() => edit(true)} />}
        </>
      )}
    </Screen>
  )
}
const s = StyleSheet.create({
  text: { fontSize: 22, lineHeight: 30, fontWeight: '700', color: '#054776', textAlign: 'center' },
})
