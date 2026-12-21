import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { digestStringAsync, CryptoDigestAlgorithm } from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { API_BASE_URL } from '../config/api'
import type { Session } from '../sync'
import { defaults, readSettings, type Preferences } from './preferences'

async function preferenceKey(session: Session) {
  const scope = JSON.stringify([API_BASE_URL, session.userId, session.childId])
  return 'fala.settings.' + (await digestStringAsync(CryptoDigestAlgorithm.SHA256, scope))
}

export function usePreferences(session: Session) {
  const [options, set] = useState(defaults)
  const [ready, setReady] = useState(Platform.OS === 'web')
  const [message, notify] = useState('')
  const [saving, setSaving] = useState(false)
  const native = Platform.OS !== 'web'
  useEffect(() => {
    if (!native) return
    let current = true
    preferenceKey(session).then(key => SecureStore.getItemAsync(key))
      .then(raw => {
        if (current && raw != null) set(readSettings(JSON.parse(raw)))
      })
      .catch(() => {
        if (current) {
          set({ ...defaults, sound: false })
          notify('Não foi possível ler as preferências. O som começa desligado.')
        }
      })
      .finally(() => { if (current) setReady(true) })
    return () => { current = false }
  }, [session, native])

  function change(value: Partial<Preferences>) {
    notify('')
    set(prev => ({ ...prev, ...value }))
  }

  async function save(clear = false) {
    if (saving || !native) return
    setSaving(true)
    try {
      const key = await preferenceKey(session)
      if (clear) {
        await SecureStore.deleteItemAsync(key)
        set(defaults)
      } else {
        await SecureStore.setItemAsync(key, JSON.stringify(options), {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        })
      }
      notify(clear ? 'Preferências removidas deste aparelho.' : 'Preferências salvas neste aparelho.')
    } catch {
      notify('Não foi possível atualizar as preferências neste aparelho.')
    } finally {
      setSaving(false)
    }
  }

  return { options, ready, native, change, saving, message, save }
}
