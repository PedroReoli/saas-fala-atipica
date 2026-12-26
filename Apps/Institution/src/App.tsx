import { EnvironmentBadge, PilotGuide } from '../../shared/web/PilotGuide'
import { PilotPanel } from '../../shared/web/PilotPanel'
import { lazy } from 'react'
import { SectionBoundary } from '../../shared/web/SectionBoundary'
const Planning = lazy(() => import('./resources/Planning').then(module => ({ default: module.Planning })))
import { SessionControls } from '../../shared/web/SessionControls'
import { useEffect, useState } from 'react'
import { AuthenticatorField, Button, Field, Notice } from '../../shared/web'
import '../../shared/web/base.css'
import '../../shared/web/workspace.css'
import { login, message, type Client, type Organization } from './client'
import { Directory } from './management/Directory'
const Dashboard = lazy(() => import('./dashboard/Dashboard').then(module => ({ default: module.Dashboard })))
const Facilities = lazy(() => import('./resources/Facilities').then(module => ({ default: module.Facilities })))
const Units = lazy(() => import('./resources/Units').then(module => ({ default: module.Units })))
const Management = lazy(() => import('./management/Management').then(module => ({ default: module.Management })))

export function App() {
  const [client, setClient] = useState<Client>()
  const [org, setOrg] = useState<Organization>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [section, open] = useState<'Acompanhamento' | 'Equipe' | 'Grupos' | 'Unidades' | 'Recursos' | 'Planejamento'>('Acompanhamento')
  function reset() {
    setClient(undefined)
    setOrg(undefined)
    setError('A sessão terminou. Entre novamente.')
  }
  useEffect(() => {
    if (!client) return
    const timer = setTimeout(reset, Math.max(0, Date.parse(client.expiresAt) - Date.now()))
    return () => clearTimeout(timer)
  }, [client])
  async function enter(form: FormData) {
    setBusy(true)
    setError('')
    try {
      setClient(
        await login(
          String(form.get('email')).trim(),
          String(form.get('password')),
          reset,
          String(form.get('otp') ?? ''),
        ),
      )
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  function leave() {
    setClient(undefined)
    setOrg(undefined)
    setBusy(true)
    client
      ?.request('/logout', 'POST', {})
      .catch(() => setError('Você saiu deste aparelho. Não foi possível confirmar a saída no servidor.'))
      .finally(() => setBusy(false))
  }
  const brand = (
    <div className="brand">
      <img width="42" height="42" alt="" src="/assets/logo/falaatipica-logo.png" />
      FalaAtípica <span>Instituição</span>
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
          <h1>Acesso institucional</h1>
          <p>Entre com sua conta para administrar a equipe ou revisar um convite da instituição.</p>
          <Field label="E-mail">
            <input name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Senha">
            <input name="password" type="password" required autoComplete="current-password" />
          </Field>
          <AuthenticatorField />
          {error && <Notice state="error">{error}</Notice>}
          <Button type="submit" busy={busy}>
            Entrar
          </Button>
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
      <main className="wrap stack">
        <PilotGuide role="manager" />
        {!org ? (
          <Directory
            client={client}
            select={(value) => {
              setOrg(value)
              open('Acompanhamento')
            }}
          />
        ) : (
          <div className="stack" key={org.id}>
            <div className="row between">
              <div>
                <span className="eyebrow">
                  {{ owner: 'Administração', manager: 'Coordenação', pro: 'Profissional' }[org.role]}
                </span>
                <h1>{org.name}</h1>
              </div>
              <Button variant="secondary" onClick={() => setOrg(undefined)}>
                Trocar instituição
              </Button>
            </div>
            <nav className="row" aria-label="Instituição">
              {(['Acompanhamento', 'Equipe', 'Grupos', 'Unidades', 'Recursos', 'Planejamento'] as const)
                .filter((s) => (s !== 'Unidades' && s !== 'Recursos' && s !== 'Planejamento') || org.role !== 'pro')
                .map((s) => (
                  <Button
                    key={s}
                    variant={s === section ? 'primary' : 'secondary'}
                    aria-current={s === section ? 'page' : undefined}
                    onClick={() => open(s)}
                  >
                    {s}
                  </Button>
                ))}
            </nav>
            <SectionBoundary key={section}>
            {section === 'Planejamento' ? (
              org.role !== 'pro' && <Planning client={client} org={org} />
            ) : section === 'Acompanhamento' ? (
              <Dashboard {...{ client, org, open }} />
            ) : section === 'Recursos' ? (
              org.role !== 'pro' && <Facilities client={client} org={org} />
            ) : section === 'Unidades' ? (
              org.role !== 'pro' && <Units client={client} org={org} />
            ) : (
              <Management key={section} {...{ client, org, section }} leave={() => setOrg(undefined)} />
            )}
            </SectionBoundary>
          </div>
        )}
      </main>
    </>
  )
}
