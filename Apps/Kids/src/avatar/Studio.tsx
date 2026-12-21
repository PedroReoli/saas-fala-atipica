import { useState } from 'react'
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Check, Dices, Undo2 } from 'lucide-react-native'
import { Action, Screen } from '../ui'
import { keys, labels, parts, shuffle, type Look, type Part } from './model'
import { Portrait } from './Portrait'
import type { useAvatar } from './useAvatar'

type Props = { avatar: ReturnType<typeof useAvatar>; calm: boolean; back: () => void }
const blue = '#054776'
export function Studio({ avatar, calm, back }: Props) {
  const { width } = useWindowDimensions()
  const [history, set] = useState([avatar.look])
  const [part, select] = useState<Part>('hair')
  const look = history[history.length - 1]
  const change = (next: Look) => set((prev) => [...prev.slice(-19), next])
  const selected = keys.filter(
    (k) => !(look.friend === 0 && k === 'fur') && !(calm && k === 'sky') && !(look.hair === 5 && k === 'dye'),
  )
  return (
    <Screen>
      <View style={s.row}>
        <Action label="Voltar" variant="secondary" disabled={avatar.busy} onPress={back} />
        <Text accessibilityRole="header" style={s.heading}>
          Meu avatar
        </Text>
      </View>
      <View style={s.row}>
        <View
          accessible
          accessibilityLabel={selected.map((k) => labels[k] + ', ' + parts[k][look[k]]).join('. ')}
        >
          <Portrait look={look} size={Math.max(96, Math.min(164, width - 202))} calm={calm} />
        </View>
        <View style={{ gap: 8 }}>
          <Action
            label="Sortear"
            icon={<Dices color={blue} />}
            disabled={avatar.busy}
            variant="secondary"
            onPress={() => {
              const next = shuffle()
              if ((next.hair === 5 && part === 'dye') || (next.friend === 0 && part === 'fur')) select('hair')
              change(next)
            }}
          />
          <Action
            label="Desfazer"
            icon={<Undo2 color={blue} />}
            disabled={avatar.busy || history.length === 1}
            variant="secondary"
            onPress={() => {
              select('hair')
              set((prev) => prev.slice(0, -1))
            }}
          />
        </View>
      </View>
      <View style={s.row}>
        {selected.map((k) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityState={{ selected: k === part }}
            disabled={avatar.busy}
            onPress={() => select(k)}
            style={[s.tab, k === part && s.active]}
          >
            <Text style={[s.text, k === part && { color: 'white' }]}>{labels[k]}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.row}>
        {parts[part].map((name, i) => {
          const candidate = { ...look, [part]: i }
          const checked = look[part] === i
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityState={{ selected: checked }}
              disabled={avatar.busy}
              onPress={() => {
                if (!checked) change(candidate)
              }}
              style={[s.option, checked && s.checked]}
            >
              <Portrait look={candidate} size={65} calm={calm} />
              {checked && (
                <View style={s.tick}>
                  <Check size={18} color="white" />
                </View>
              )}
              <Text style={s.text}>{name}</Text>
            </Pressable>
          )
        })}
      </View>
      {!!avatar.message && <Text accessibilityLiveRegion="polite">{avatar.message}</Text>}
      <Action
        label="Usar meu avatar"
        busy={avatar.busy}
        onPress={async () => {
          if (await avatar.save(look)) back()
        }}
      />
      <Text style={s.note}>
        {avatar.native ? 'Fica só neste aparelho.' : 'Fica até sair ou recarregar a página.'} Voltar descarta
        as mudanças.
      </Text>
    </Screen>
  )
}
const s = StyleSheet.create({
  heading: { color: blue, fontSize: 26, fontWeight: '800' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 },
  tab: {
    minHeight: 48,
    paddingHorizontal: 11,
    justifyContent: 'center',
    backgroundColor: '#e9f2fa',
    borderRadius: 16,
  },
  active: { backgroundColor: blue },
  option: {
    width: '30%',
    maxWidth: 125,
    alignItems: 'center',
    borderRadius: 18,
    paddingVertical: 6,
    borderWidth: 3,
    borderColor: '#e4edf4',
    minHeight: 111,
    justifyContent: 'center',
  },
  checked: { borderColor: blue },
  tick: { position: 'absolute', top: 2, right: 2, backgroundColor: blue, padding: 2, borderRadius: 14 },
  text: { color: blue, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  note: { color: blue, fontSize: 16, textAlign: 'center' },
})
