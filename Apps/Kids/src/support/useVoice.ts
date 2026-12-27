import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import * as Speech from 'expo-speech'

export function useVoice(sound: boolean, slow: boolean) {
  const [error, notify] = useState(false)
  const serial = useRef(0)
  const stop = useCallback(() => {
    const id = ++serial.current
    void Speech.stop().catch(() => {
      if (id === serial.current) notify(true)
    })
  }, [])
  useEffect(() => {
    const listener = AppState.addEventListener('change', value => {
      if (value !== 'active') stop()
    })
    return () => {
      listener.remove()
      stop()
      serial.current++
    }
  }, [stop])
  function say(text: string) {
    if (!sound) return
    const id = ++serial.current
    notify(false)
    const failed = () => {
      if (id === serial.current) notify(true)
    }
    Speech.stop().then(() => {
      if (id === serial.current)
        Speech.speak(text, { language: 'pt-BR', rate: slow ? 0.65 : 0.85, onError: failed })
    }).catch(failed)
  }
  return { say, stop, error }
}
