import { useEffect, useRef, useState } from 'react'
import { client, sessionSchema, type Session } from '../model'
import { API_BASE_URL } from '../config/api'

type Identity = {
  initialize: (options: {
    client_id: string
    callback: (result: { credential: string }) => void
    auto_select: boolean
  }) => void
  renderButton: (target: HTMLElement, options: object) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: Identity } }
  }
}
const googleId = import.meta.env.VITE_GOOGLE_CLIENT_ID
const request = client(API_BASE_URL, () => {})
export function Login({ enter, notice }: { enter: (s: Session) => void; notice: string }) {
  const [error, setError] = useState(notice)
  const [busy, setBusy] = useState(false)
  const [enabled, enable] = useState(false)
  const locked = useRef(false)
  const code = useRef<HTMLInputElement>(null)
  const area = useRef<HTMLDivElement>(null)
  async function login(path: string, body: object) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      const otp = code.current?.value.trim()
      if (code.current) code.current.value = ''
      enter(await request(path, sessionSchema, otp ? { ...body, otp } : body))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  useEffect(() => {
    if (!enabled || !googleId) return
    let active = true
    const script = document.createElement('script')
    const unavailable = () => {
      if (active) {
        enable(false)
        setError('Google indisponível. Tente novamente ou use seu e-mail.')
      }
    }
    function show() {
      if (!active) return
      const id = window.google?.accounts.id
      if (!id || !area.current) return unavailable()
      id.initialize({
        client_id: googleId,
        auto_select: false,
        callback: ({ credential }) => {
          if (active) void login('google', { idToken: credential })
        },
      })
      id.renderButton(area.current, { theme: 'outline', size: 'large', locale: 'pt-BR' })
    }
    if (window.google) show()
    else {
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = show
      script.onerror = unavailable
      document.head.append(script)
    }
    return () => {
      active = false
      script.remove()
    }
  }, [enabled]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className="login">
      <div className="card">
        <div className="brand">
          <img width="44" height="44" src="/assets/logo/falaatipica-logo.png" alt="" /> FalaAtípica
        </div>
        <h1>Administração</h1>
        <p>Use uma conta de administrador autorizada.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            void login('login', { email: String(data.get('email')).trim(), password: data.get('password') })
          }}
        >
          <label>
            E-mail
            <input name="email" type="email" required autoComplete="username" />
          </label>
          <label>
            Senha
            <input name="password" type="password" required autoComplete="current-password" />
          </label>
          <label>
            Código do autenticador, se configurado
            <input
              ref={code}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder="6 dígitos"
              disabled={busy}
            />
          </label>
          <button disabled={busy}>{busy ? 'Verificando…' : 'Entrar'}</button>
          {error && <p role="alert">{error}</p>}
        </form>
        {googleId && (
          <div className="google" ref={area}>
            {!enabled && (
              <button className="light" disabled={busy} onClick={() => enable(true)}>
                Usar conta Google vinculada
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
