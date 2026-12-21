import { useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { digestStringAsync, CryptoDigestAlgorithm } from 'expo-crypto'
import { API_BASE_URL } from '../config/api'
import type { Session } from '../sync'
import { initial, readLook, scope, type Look } from './model'

const native = Platform.OS !== 'web'
function key(session: Session) {
  return digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    scope(API_BASE_URL, session.userId, session.childId),
  ).then((hash) => 'fala.avatar.' + hash)
}

// Home is remounted per session. Nothing survives a web logout.
export function useAvatar(session: Session) {
  const [look, setLook] = useState(initial)
  const [ready, setReady] = useState(!native)
  const [busy, setBusy] = useState(false)
  const [message, notify] = useState('')
  const writing = useRef(false)
  useEffect(() => {
    if (!native) return
    let active = true
    key(session)
      .then((id) => SecureStore.getItemAsync(id))
      .then((raw) => {
        if (active && raw !== null) setLook(readLook(JSON.parse(raw)))
      })
      .catch(() => {
        if (active) notify('Não consegui abrir seu avatar. Você pode criar outro.')
      })
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [session])

  async function save(draft: Look | null) {
    if (!ready || writing.current) return false
    writing.current = true
    setBusy(true)
    try {
      const next = draft === null ? initial : readLook(draft)
      if (native) {
        const id = await key(session)
        if (draft === null) await SecureStore.deleteItemAsync(id)
        else
          await SecureStore.setItemAsync(id, JSON.stringify(next), {
            keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          })
      }
      setLook(next)
      notify(draft === null ? 'Avatar removido.' : '')
      return true
    } catch {
      notify('Não foi possível atualizar o avatar. Tente outra vez.')
      return false
    } finally {
      writing.current = false
      setBusy(false)
    }
  }
  return { look, ready, native, save, busy, message }
}
