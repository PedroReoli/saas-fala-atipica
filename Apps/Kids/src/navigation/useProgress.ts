import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import type { GameId } from '../games/types'
import { recommendations, difficulty, syncProgress, ApiError, type Session } from '../sync'

export function useProgress(session: Session) {
  const [suggested, suggest] = useState<GameId[]>([])
  const [limits, constrain] = useState({ min: 1, max: 3, adaptive: false })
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
          const [games, range] = await Promise.allSettled([recommendations(session), difficulty(session)])
          for (const result of [games, range]) {
            if (result.status === 'rejected' && result.reason instanceof ApiError &&
                [401, 403].includes(result.reason.status)) throw result.reason
          }
          if (games.status === 'rejected') throw games.reason
          suggest(previous => previous.join() === games.value.join() ? previous : games.value)
          if (range.status === 'fulfilled') constrain(old => old.min === range.value.min && old.max === range.value.max && old.adaptive === range.value.adaptive ? old : range.value)
          setUnavailable(range.status === 'rejected')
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
  return { suggested, limits, unavailable, pending, total, achievements, error, expired, busy, refresh }
}
