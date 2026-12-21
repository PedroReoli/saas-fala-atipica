import AsyncStorage from '@react-native-async-storage/async-storage'
import { AESEncryptionKey, AESSealedData, aesEncryptAsync, aesDecryptAsync } from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { protectQueue } from './protectQueue'

const id = 'fala.kids.queue.v1'
const bytes = (value: string) => new TextEncoder().encode(value)
async function getOrCreate() {
  const saved = await SecureStore.getItemAsync(id)
  if (saved !== null) return AESEncryptionKey.import(saved, 'base64')
  // Uma chave perdida exige recuperação assistida. Não substitua a chave
  // quando ainda há conteúdo cifrado aguardando envio.
  for (const key of await AsyncStorage.getAllKeys()) {
    if (key.startsWith('fa:kids:') && (await AsyncStorage.getItem(key))?.startsWith('sealed.')) {
      throw Error('Chave da fila indisponível.')
    }
  }
  const key = await AESEncryptionKey.generate()
  await SecureStore.setItemAsync(id, await key.encoded('base64'), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
  return key
}

export default protectQueue(AsyncStorage, getOrCreate, {
  async seal(key, scope, value) {
    const data = await aesEncryptAsync(bytes(value), key, { additionalData: bytes(scope) })
    return data.combined('base64')
  },
  async open(key, scope, value) {
    const data = await aesDecryptAsync(AESSealedData.fromCombined(value), key, {
      additionalData: bytes(scope),
    })
    return new TextDecoder().decode(data)
  },
})
