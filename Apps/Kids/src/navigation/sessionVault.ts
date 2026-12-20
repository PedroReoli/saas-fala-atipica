import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { API_BASE_URL } from '../config/api'
import type { Session } from '../sync'

const key = 'fala.kids.session.v1'
export async function remember(session: Session | null) {
  if (Platform.OS === 'web') return
  if (!session) return SecureStore.deleteItemAsync(key)
  await SecureStore.setItemAsync(key, JSON.stringify({ session, origin: API_BASE_URL }), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
}
export async function resume(): Promise<Session | null> {
  if (Platform.OS === 'web') return null
  const value = await SecureStore.getItemAsync(key)
  if (!value) return null
  const { session, origin } = JSON.parse(value)
  if (origin !== API_BASE_URL || !session?.token || !(Date.parse(session.expiresAt) > Date.now())) {
    await remember(null)
    return null
  }
  return session
}
