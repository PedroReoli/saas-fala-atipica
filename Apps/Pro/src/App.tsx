import { EnvironmentBadge, PilotGuide } from '../../shared/web/PilotGuide'
import { PilotPanel } from '../../shared/web/PilotPanel'
import { Support } from './license/Support'
import { SessionControls } from '../../shared/web/SessionControls'
import { useEffect, useState } from 'react'
import { AuthenticatorField, Button, Field, Notice } from '../../shared/web'
import { login, message, type Client, type Child } from './clinical/client'
import { Access } from './license/Access'
import { contact } from './license/model'
import { Dashboard } from './clinical/Dashboard'
import { Patient } from './clinical/Patient'

export function App() {
  const [client, setClient] = useState<Client>()
  const [active, setActive] = useState<Child>()
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function reset(reason: string) {
    setClient(undefined)
    setActive(undefined)
    setDirty(false)
    setError(reason)
  }
  useEffect(() => {
    if (!client) return
    const timer = setTimeout(
      () => reset('Sessão encerrada. Entre novamente.'),
      Math.max(0, Date.parse(client.expiresAt) - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [client])
  useEffect(() => {
    if (!dirty) return
    function prevent(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty])
  async function enter(form: FormData) {
    setBusy(true)
    setError('')
    try {
      const current = await login(String(form.get('email')).trim(), String(form.get('password')), () =>
        reset('Acesso interrompido. Confira seus vínculos e entre novamente.'),
        String(form.get('otp') ?? ''),
      )
      setClient(current)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  function guard() {
    if (dirty && !window.confirm('Descartar as alterações que ainda não foram salvas?')) return false
    setDirty(false)
    return true
  }
  function leave() {
    if (!guard()) return
    reset('')
    setBusy(true)
    client
      ?.request('/logout', 'POST', {})
      .catch(() => setError('Você saiu deste aparelho. O servidor não confirmou a saída.'))
      .finally(() => setBusy(false))
  }
  const brand = (
    <div className="brand">
      <img width="42" height="42" alt="" src="/assets/logo/falaatipica-logo.png" />
      FalaAtípica <span>Pro</span>
    </div>
  )
  if (!client)
    return (
      <main className="login">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault()
            void enter(new FormData(e.currentTarget))
          }}
        >
          {brand}
          <EnvironmentBadge />
          <h1>Acesso profissional</h1>
          <Field label="E-mail">
            <input required name="email" autoComplete="email" type="email" />
          </Field>
          <Field label="Senha">
            <input required name="password" autoComplete="current-password" type="password" />
          </Field>
          <AuthenticatorField />
          {!!error && <Notice state="error">{error}</Notice>}
          <Button type="submit" busy={busy}>
            Entrar
          </Button>
          <a href={contact}>Ainda não tem conta? Fale com Pedro por e-mail</a>
        </form>
      </main>
    )
  return (
    <>
      <header className="mast">
        <div className="wrap row between">
          {brand}
          <div className="row">
            {client.user.name}
            <SessionControls client={client} />
            <PilotPanel client={client} />
            <Button variant="secondary" onClick={leave}>
              Sair da conta
            </Button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <PilotGuide role="pro" />
        <Access client={client}>
          {active ? (
            <Patient
              key={active.id}
              client={client}
              child={active}
              dirty={setDirty}
              guard={guard}
              back={() => {
                if (guard()) setActive(undefined)
              }}
            />
          ) : (
            <Dashboard client={client} open={setActive} />
          )}
        </Access>
        <Support client={client} />
      </main>
    </>
  )
}
