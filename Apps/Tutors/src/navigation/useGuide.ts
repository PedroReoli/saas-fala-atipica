import { useState } from 'react'
import { Alert, Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'

const key = 'fala.guide.tutors.1'
const completed = 3

// Uma marca por instalação. Não vincular a uma conta nem guardar conteúdo do guia.
function firstStep() {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(key) === 'done' ? completed : 0
    return new File(Paths.document, key).exists ? completed : 0
  } catch {
    return 0
  }
}

export function useGuide() {
  const [step, set] = useState(firstStep)
  function go(next:number) {
    set(next)
    if (next !== completed) return
    try {
      if (Platform.OS === 'web') localStorage.setItem(key, 'done')
      else new File(Paths.document, key).create({ overwrite:true })
    } catch {
      Alert.alert('Preferência temporária', 'O guia pode reaparecer no próximo acesso.')
    }
  }
  return [step, go] as const
}
