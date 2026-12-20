import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import type { GameId } from '../games/types'
import { recommendations, syncProgress, ApiError, type Session } from '../sync'

export function useProgress(session: Session) {
  const [suggested, suggest] = useState<GameId[]>([])
  const [unavailable, setUnavailable] = useState(false)
  const [pending, setPending] = useState(0)
  const [achievements, setAchievements] = useState<string[]>([])
  const [total, setTotal] = useState<number>()
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const repeat = useRef(false)
  const refresh = useCallback(async () => {
    if (running.current) {
      repeat.current = true
      return
    }
    running.current = true
    setBusy(true)
    try {
      do {
        repeat.current = false
        const data = await syncProgress(session, setPending)
        setTotal(data.total)
        setAchievements(data.achievements)
        setError('')
        try {
          suggest(await recommendations(session))
          setUnavailable(false)
        } catch (error) {
          if (error instanceof ApiError && [401, 403, 404].includes(error.status)) throw error
          suggest([])
          setUnavailable(true)
        }
      } while (repeat.current)
    } catch (e) {
      suggest([])
      setError(e instanceof Error ? e.message : 'Não foi possível sincronizar.')
      if (e instanceof ApiError && [401, 403, 404].includes(e.status)) {
        setExpired(true)
        setAchievements([])
        setTotal(undefined)
      }
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [session])
  useEffect(() => {
    if (expired) return
    void refresh()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh()
    })
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void refresh()
    }, 60000)
    return () => {
      clearInterval(interval)
      subscription.remove()
    }
  }, [refresh, expired])
  return { suggested, unavailable, pending, total, achievements, error, expired, busy, refresh }
}
