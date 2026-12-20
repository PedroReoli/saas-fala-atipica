import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { history, loadPending, sync, ApiError, type Session } from '../sync'

export function useProgress(session: Session) {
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
        setPending((await loadPending(session)).length)
        await sync(session)
        setPending((await loadPending(session)).length)
        const data = await history(session)
        setTotal(data.total)
        setAchievements(data.achievements)
        setError('')
      } while (repeat.current)
    } catch (e) {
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
  return { pending, total, achievements, error, expired, busy, refresh }
}
