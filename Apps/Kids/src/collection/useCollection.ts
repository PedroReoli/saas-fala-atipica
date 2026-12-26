import { Platform } from 'react-native'
import { useEffect, useRef, useState } from 'react'
import { digestStringAsync, CryptoDigestAlgorithm } from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import type { Session } from '../sync'
import { API_BASE_URL } from '../config/api'
import { choices } from '../screens/choices'
import { islands } from '../world/story'
import { blank, readAlbum, earn, wear, type Album } from './rules'

export const stamps = [
  ...Object.entries(choices).map(([id, [name]]) => ({ id, name })),
  { id: 'trail', name: 'Trilha das pistas' },
  ...islands.map(({ name }, index) => ({ id: 'story-' + index, name })),
]
const ids = stamps.map(s => s.id)
const native = Platform.OS !== 'web'

export function useCollection(session: Session) {
  const [album, display] = useState(blank)
  const [ready, loaded] = useState(!native)
  const [message, warn] = useState('')
  const current = useRef(blank)
  const key = useRef('')
  const writable = useRef(false)
  const writes = useRef(Promise.resolve())
  useEffect(() => {
    if (!native) return
    let active = true
    async function load() {
      const scope = JSON.stringify([API_BASE_URL, session.userId, session.childId])
      const id = 'fala.collection.' + await digestStringAsync(CryptoDigestAlgorithm.SHA256, scope)
      if (!active) return
      key.current = id
      const value = await SecureStore.getItemAsync(id)
      if (!active) return
      if (value !== null) {
        current.current = readAlbum(JSON.parse(value), ids)
        display(current.current)
      }
      writable.current = true
    }
    load().catch(() => {
      if (active) warn('Não consegui abrir o álbum. As novas escolhas valem só nesta sessão.')
    }).finally(() => { if (active) loaded(true) })
    return () => { active = false }
  }, [session])
  function change(next: Album, clear = false) {
    if (!ready || (current.current === next && !clear)) return
    current.current = next
    display(next)
    if (!native) return
    if (!key.current) {
      if (clear) warn('Não foi possível confirmar a exclusão. Entre de novo e tente outra vez.')
      return
    }
    const id = key.current
    writes.current = writes.current.then(async () => {
      if (clear) {
        await SecureStore.deleteItemAsync(id)
        writable.current = true
      } else {
        // Não substitua uma coleção ilegível sem o pedido explícito de exclusão.
        if (!writable.current) return
        await SecureStore.setItemAsync(id, JSON.stringify(next), {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        })
      }
      warn('')
    }).catch(() => warn('Não consegui atualizar o álbum neste aparelho. Tente de novo.'))
  }
  return {
    album, ready, message, native,
    award: (stamp: string) => { if (ids.includes(stamp)) change(earn(current.current, stamp)) },
    select: (id: number | null) => change(wear(current.current, id)),
    clear: () => change(blank, true),
  }
}
