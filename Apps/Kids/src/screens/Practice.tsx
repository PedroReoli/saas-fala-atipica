import { useState, useEffect, useRef } from 'react'
import { Text, View, Pressable } from 'react-native'
import {
  Sun,
  Moon,
  Flower2,
  TreeDeciduous,
  House,
  Fish,
  Cat,
  Dog,
  Apple,
  Banana,
  Book,
  Car,
} from 'lucide-react-native'
import { randomUUID } from 'expo-crypto'
import * as Speech from 'expo-speech'
import { Action, Header, Screen, QueryState } from '../ui'
import { practice, type Session, ApiError } from '../sync'

const pictures = {
  Sol: Sun,
  Lua: Moon,
  Flor: Flower2,
  Árvore: TreeDeciduous,
  Casa: House,
  Peixe: Fish,
  Gato: Cat,
  Cachorro: Dog,
  Maçã: Apple,
  Banana,
  Livro: Book,
  Carro: Car,
}
type Picture = keyof typeof pictures
type Task = { id: string; prompt: string; options: Picture[]; mode: 'picture' | 'word' }
function parse(value: unknown): Task[] {
  if (!Array.isArray(value) || value.length > 25) throw Error()
  return value.map((row) => {
    if (
      !row ||
      typeof row.id !== 'string' ||
      !/^[a-f0-9-]{36}$/i.test(row.id) ||
      typeof row.prompt !== 'string' ||
      row.prompt.length > 140 ||
      !['picture', 'word'].includes(row.mode) ||
      !Array.isArray(row.options) ||
      row.options.length < 2 ||
      row.options.length > 5 ||
      !row.options.every(
        (item: unknown) => typeof item === 'string' && Object.prototype.hasOwnProperty.call(pictures, item),
      )
    )
      throw Error()
    const options = [...row.options]
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[options[i], options[j]] = [options[j], options[i]]
    }
    return { ...row, options }
  })
}

export function Practice({
  session,
  back,
  sound,
  slow,
  calm,
}: {
  session: Session
  back: () => void
  sound: boolean
  slow: boolean
  calm: boolean
}) {
  const [items, setItems] = useState<Task[]>()
  const [task, select] = useState<Task>()
  const [reload, refresh] = useState(0)
  const [failed, error] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, finish] = useState<boolean>()
  const pending = useRef<{ id: string; task: string; choice: string } | null>(null)
  const locked = useRef(false)
  useEffect(() => {
    let active = true
    practice(session)
      .then((data) => {
        if (active) setItems(parse(data.items))
      })
      .catch(() => {
        if (active) error('Precisamos de conexão para abrir as atividades.')
      })
    return () => {
      active = false
      void Speech.stop()
    }
  }, [reload, session])
  function list() {
    select(undefined)
    setItems(undefined)
    finish(undefined)
    error('')
    pending.current = null
    refresh((i) => i + 1)
  }
  async function send(choice: string) {
    if (!task || locked.current) return
    locked.current = true
    setBusy(true)
    error('')
    try {
      pending.current ??= { id: randomUUID(), task: task.id, choice }
      const data = await practice(session, pending.current)
      finish(data.correct === true)
      pending.current = null
    } catch (e) {
      if (e instanceof ApiError && [401, 403, 404, 409].includes(e.status)) {
        pending.current = null
        select(undefined)
        setItems(undefined)
        error('Esta atividade não está disponível agora.')
      } else error('Não consegui confirmar sua escolha. Vamos tentar de novo?')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  return (
    <Screen>
      <Header title="Minhas atividades" subtitle={task?.prompt} onBack={task ? list : back} />
      {failed ? (
        <>
          <QueryState state="error" message={failed} />
          <Action
            label="Tentar novamente"
            onPress={() => {
              if (pending.current) void send(pending.current.choice)
              else list()
            }}
          />
        </>
      ) : done !== undefined ? (
        <>
          <QueryState
            state="success"
            message={done ? 'Você encontrou!' : 'Vamos continuar aprendendo juntos.'}
          />
          <Action label="Ver atividades" onPress={list} />
        </>
      ) : task ? (
        <>
          {sound && (
            <Action
              variant="secondary"
              label="Ouvir a pergunta"
              onPress={() => {
                void Speech.stop().then(() =>
                  Speech.speak(task.prompt, { language: 'pt-BR', rate: slow ? 0.7 : 1 }),
                )
              }}
            />
          )}
          <View style={{ gap: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
            {task.options.map((k, i) => {
              const Icon = pictures[k]
              return (
                <Pressable
                  key={k}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel={k}
                  onPress={() => void send(k)}
                  style={({ pressed }) => ({
                    minHeight: 112,
                    width: '46%',
                    padding: 8,
                    borderRadius: 22,
                    borderWidth: 3,
                    borderColor: pressed ? '#064575' : '#d4e7f9',
                    backgroundColor: calm ? 'white' : ['#e5f2ff', '#fff3cc', '#dbfaeb'][i % 3],
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  {task.mode === 'picture' ? (
                    <Icon size={68} color="#054776" />
                  ) : (
                    <Text style={{ fontSize: 21, fontWeight: '700', color: '#054776' }}>{k}</Text>
                  )}
                </Pressable>
              )
            })}
          </View>
          {busy && <QueryState state="loading" />}
        </>
      ) : !items ? (
        <QueryState state="loading" />
      ) : items.length ? (
        items.map((item, i) => (
          <Action key={item.id} label={i + 1 + ' · ' + item.prompt} onPress={() => select(item)} />
        ))
      ) : (
        <QueryState state="empty" message="Por enquanto, escolha um jogo no início." />
      )}
    </Screen>
  )
}
