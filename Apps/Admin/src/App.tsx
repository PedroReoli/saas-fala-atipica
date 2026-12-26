import { EnvironmentBadge, PilotGuide } from '../../shared/web/PilotGuide'
import { lazy } from 'react'
import { SectionBoundary } from '../../shared/web/SectionBoundary'
const Beta = lazy(() => import('./operations/Beta'))
const Devices = lazy(() => import('./access/Devices').then(module => ({ default: module.Devices })))
const Commercial = lazy(() => import('./commerce/Commercial').then(module => ({ default: module.Commercial })))
const Control = lazy(() => import('./operations/Control').then(module => ({ default: module.Control })))
const Support = lazy(() => import('./operations/Support').then(module => ({ default: module.Support })))
const Operations = lazy(() => import('./operations/Operations').then(module => ({ default: module.Operations })))
const Sponsorship = lazy(() => import('./commerce/Sponsorship').then(module => ({ default: module.Sponsorship })))
const PrivacyAudit = lazy(() => import('./operations/PrivacyAudit').then(module => ({ default: module.PrivacyAudit })))
const Invoices = lazy(() => import('./commerce/Invoices').then(module => ({ default: module.Invoices })))
import type { ProLicense } from './model'
import { useEffect, useState, useMemo } from 'react'
import { ShieldCheck, Users, ReceiptText, History, LogOut, RefreshCw, Plus } from 'lucide-react'
import { z } from 'zod'
import { API_BASE_URL } from './config/api'
import { Login } from './access/Login'
import { Authenticator } from './access/Authenticator'
import { Editor, type Edit } from './access/Editor'
import {
  client,
  pages,
  dashboard,
  pageSize,
  money,
  roles,
  categories,
  progress,
  plans,
  states,
  proStates,
  type Section,
  type Session,
} from './model'
const tabs = {
  accounts: 'Contas',
  'pro-licenses': 'Profissionais',
  licenses: 'Licenças',
  audit: 'Auditoria',
  privacy: 'Privacidade',
}
const icons = {
  accounts: Users,
  'pro-licenses': ReceiptText,
  licenses: ReceiptText,
  audit: History,
  privacy: ShieldCheck,
}
type Result = { stats: z.infer<typeof dashboard>; list: z.infer<(typeof pages)[Section]> }
const expired = 'Sessão encerrada. Entre novamente.'
function Panel({ session, leave }: { session: Session; leave: (reason: string) => void }) {
  const request = useMemo(() => client(API_BASE_URL, () => leave(expired), session.token), [session, leave])
  const [section, select] = useState<Section>('accounts')
  const [offset, move] = useState(0)
  const [cursors, setCursors] = useState<number[]>([])
  const cursor = section === 'audit' ? cursors.at(-1) : undefined
  const [reload, refresh] = useState(0)
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [extra, show] = useState<'beta' | 'control' | 'operations' | 'sponsor' | 'privacy' | 'commercial' | 'support' | 'devices' | ProLicense>()
  const [edit, setEdit] = useState<Edit | {kind: 'authenticator', row: import('./model').Account}>()
  useEffect(() => {
    const timer = setTimeout(() => leave(expired), Math.max(0, Date.parse(session.expiresAt) - Date.now()))
    const verify = () => {
      if (document.visibilityState === 'visible')
        void request('me', z.object({ role: z.literal('admin') })).catch(() => leave(expired))
    }
    const check = setInterval(verify, 60000)
    document.addEventListener('visibilitychange', verify)
    return () => {
      clearTimeout(timer)
      clearInterval(check)
      document.removeEventListener('visibilitychange', verify)
    }
  }, [session, request, leave])
  useEffect(() => {
    let active = true
    if (extra) return
    Promise.all([
      request('dashboard', dashboard),
      request<Result['list']>(
        section + '?limit=' + pageSize + (cursor ? '&beforeId=' + cursor : '&offset=' + offset),
        pages[section],
      ),
    ])
      .then(([stats, list]) => {
        if (active) setResult({ stats, list })
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [request, section, offset, reload, cursor, extra])
  function open(key: Section, skip = 0, status = '') {
    show(undefined)
    setError('')
    setNotice(status)
    if (key !== 'audit' || skip === 0) setCursors([])
    else if (skip < offset) setCursors((list) => list.slice(0, -1))
    else if (skip > offset) {
      const last = result?.list.items.at(-1)
      if (!last || !('action' in last)) return
      setCursors((list) => [...list, last.id])
    }
    setResult(undefined)
    select(key)
    move(skip)
    refresh((n) => n + 1)
  }
  const [leaving, setLeaving] = useState(false)
  async function exit() {
    setLeaving(true)
    try {
      await request('logout', z.object({ revoked: z.literal(true) }), {})
      leave('')
    } catch {
      leave('Sessão local encerrada. A revogação no servidor não foi confirmada.')
    }
  }
  if (leaving)
    return (
      <main className="login">
        <div className="card" role="status">
          Encerrando sessão…
        </div>
      </main>
    )
  const stats = result?.stats
  const total = (result?.list.total ?? 0) + (section === 'audit' ? offset : 0)
  return (
    <>
      <header>
        <div className="brand">
          <img width="40" height="40" src="/assets/logo/falaatipica-logo.png" alt="" /> FalaAtípica
        </div>
        <span>{session.user.name}</span>
        <button className="light" onClick={exit}>
          <LogOut size={18} /> Sair
        </button>
      </header>
      <main className="content">
        <PilotGuide role="admin" />
        <div className="actions">
          <h1>Administração</h1>
          {extra ? <button className="light" onClick={() => open(section, offset)}>Voltar ao painel</button> :
          <button className="light" onClick={() => open(section, offset)}>
            <RefreshCw size={17} /> Atualizar
          </button>}
        </div>
        <SectionBoundary key={typeof extra==='string'?extra:'main'}>
        {extra === 'beta' ? <Beta request={request} /> : extra === 'control' ? <Control request={request} /> : extra === 'operations' ? <Operations request={request} /> :
          extra === 'commercial' ? <Commercial request={request} /> :
          extra === 'sponsor' ? <Sponsorship request={request} /> :
          extra === 'devices' ? <Devices request={request} /> :
          extra === 'support' ? <Support request={request} /> :
          extra === 'privacy' ? <PrivacyAudit request={request} /> :
          extra ? <Invoices request={request} row={extra} /> :
          <>
        {stats && (
          <div className="stats">
            <article>
              Contas<strong>{stats.accounts}</strong>
              <small>{stats.blocked} com acesso bloqueado</small>
            </article>
            <article>
              Licenças institucionais ativas<strong>{stats.activeLicenses}</strong>
              <small>
                {stats.organizations} organizações · {stats.expiredLicenses} vencidas
              </small>
            </article>
            <article>
              Mensalidade institucional<strong>{money(stats.monthlyCents)}</strong>
              <small>Valor previsto · sem conciliação de pagamentos</small>
            </article>
          </div>
        )}
        <nav aria-label="Administração">
          {(Object.keys(tabs) as Section[]).map((key) => {
            const Icon = icons[key]
            return (
              <button
                key={key}
                className={section === key ? '' : 'light'}
                aria-current={section === key ? 'page' : undefined}
                onClick={() => open(key)}
              >
                <Icon size={18} />
                {tabs[key]}
              </button>
            )
          })}
          <button className="light" onClick={() => show('operations')}>Operação e contratos</button>
          <button className="light" onClick={() => show('beta')}>Piloto e avaliações</button>
          <button className="light" onClick={() => show('control')}>Central de operações</button>
          <button className="light" onClick={() => show('commercial')}>Comercial</button>
          <button className="light" onClick={() => show('sponsor')}>Patrocínios</button>
          <button className="light" onClick={() => show('devices')}>Dispositivos e versões</button>
          <button className="light" onClick={() => show('support')}>Atendimento profissional</button>
          <button className="light" onClick={() => show('privacy')}>Auditoria LGPD</button>
        </nav>
        <section className="card">
          <div className="actions">
            <h2>{tabs[section]}</h2>
            {section === 'accounts' && (
              <button onClick={() => setEdit({ kind: 'create' })}>
                <Plus size={18} />
                Nova conta
              </button>
            )}
          </div>
          {section === 'pro-licenses' && (
            <p>
              Confira o cadastro e combine as condições com o profissional por e-mail antes de liberar o
              acesso. A aprovação não gera cobrança automática.
            </p>
          )}
          {section === 'licenses' && (
            <p>
              Registre os contratos por organização. Se a exigência de licença estiver ativa, a suspensão
              impede novos grupos e convites. A equipe mantém acesso ao histórico.
            </p>
          )}
          {section === 'privacy' && (
            <p>
              Verifique a identidade e a representação por canal privado antes de responder. Este painel
              acompanha pedidos, sem acessar ou excluir dados clínicos.
            </p>
          )}
          {section === 'audit' && (
            <p>
              Horários locais. A identificação dos atores usa referências internas. Nenhum texto clínico é
              exibido.
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          {error ? (
            <p role="alert">{error}</p>
          ) : !result ? (
            <p role="status">Consultando…</p>
          ) : (
            <>
              {!result.list.items.length && <p>Nenhum registro nesta página.</p>}
              <ul>
                {result.list.items.map((row) =>
                  'proId' in row ? (
                    <li key={row.proId}>
                      <div>
                        <b>{row.name}</b>
                        <small>{row.email}</small>
                        <small>Ref. {row.proId}</small>
                      </div>
                      <span>
                        {proStates[row.status]}
                        {row.monthlyCents !== null && <small>{money(row.monthlyCents)} por mês</small>}
                        {row.plan && <small>{row.plan.label} · {row.linkedChildren}/{row.plan.childLimit} crianças
                          {row.plan.kind === 'trial' && ' · Teste gratuito'}
                          {row.plan.kind === 'coupon' && ' · Cupom ' + row.plan.coupon}
                        </small>}
                        {row.checkedAt && <small>Conferido em {row.checkedAt.slice(0,10).split('-').reverse().join('/')} UTC · {row.verification === 'registry' ? 'Registro profissional' : 'Formação'}</small>}
                        {row.overdueCents > 0 && <small>Em atraso · {money(row.overdueCents)}</small>}
                        {row.expiresAt && (
                          <small>Até {row.expiresAt.slice(0, 10).split('-').reverse().join('/')} UTC</small>
                        )}
                      </span>
                      <div className="buttons">
                      <button className="light" onClick={() => setEdit({ kind: 'pro', row })}>
                        {row.status === 'pending' ? 'Analisar pedido' : 'Gerenciar acesso'}
                      </button>
                      <button className="light" onClick={() => show(row)}>Faturas</button>
                      </div>
                    </li>
                  ) : 'kind' in row ? (
                    <li key={row.id}>
                      <div>
                        <b>
                          {categories[row.kind]} · {progress[row.state]}
                        </b>
                        <small>Protocolo {row.id}</small>
                        <small>Conta {row.accountId}</small>
                      </div>
                      <span>Recebido em {new Date(row.createdAt).toLocaleString('pt-BR')}</span>
                      {row.state !== 'answered' && (
                        <button className="light" onClick={() => setEdit({ kind: 'privacy', row })}>
                          {row.state === 'received' ? 'Iniciar análise' : 'Registrar resposta'}
                        </button>
                      )}
                    </li>
                  ) : 'blocked' in row ? (
                    <li key={row.id}>
                      <div>
                        <b>{row.name}</b>
                        <small>{row.email}</small>
                        <small>Ref. {row.id}</small>
                        {row.authenticator && <small>{{ pending: 'Autenticador pendente', issued: 'Aguardando primeiro código', confirmed: 'Autenticador confirmado' }[row.authenticator]}</small>}
                      </div>
                      <span>
                        {roles[row.role]} · {row.blocked ? 'Bloqueada' : 'Ativa'}
                      </span>
                      <div className="actions">
                      {!row.blocked && row.authenticator && (
                        <button className="light" onClick={() => setEdit({ kind: 'authenticator', row })}>
                          Autenticador
                        </button>
                      )}
                      <button className="light" onClick={() => setEdit({ kind: 'block', row })}>
                        {row.blocked ? 'Desbloquear' : 'Bloquear'}
                      </button>
                      </div>
                    </li>
                  ) : 'orgId' in row ? (
                    <li key={row.orgId}>
                      <div>
                        <b>{row.name}</b>
                        <small>
                          {row.expiresAt
                            ? 'Até ' + row.expiresAt.slice(0, 10).split('-').reverse().join('/') + ' UTC'
                            : 'Sem vencimento cadastrado'}
                        </small>
                      </div>
                      <span>
                        {states[row.status]}
                        {row.status !== 'none' && ' · ' + plans[row.plan] + ' · ' + money(row.monthlyCents)}
                      </span>
                      <button className="light" onClick={() => setEdit({ kind: 'license', row })}>
                        {row.status === 'none' ? 'Conceder licença' : 'Editar licença'}
                      </button>
                    </li>
                  ) : (
                    <li key={row.id}>
                      <div>
                        <b>{row.action}</b>
                        <small>
                          Evento {row.id} · {new Date(row.createdAt).toLocaleString('pt-BR')}
                        </small>
                      </div>
                      {row.requestId && <small>Requisição {row.requestId}</small>}
                      <span>Ator · {row.actorId ?? 'Sem identificação'}</span>
                    </li>
                  ),
                )}
              </ul>
              <div className="actions">
                <small>
                  {total} registros · página {1 + offset / pageSize}
                </small>
                <div className="buttons">
                  <button
                    className="light"
                    disabled={!offset}
                    onClick={() => open(section, offset - pageSize)}
                  >
                    Anterior
                  </button>
                  <button
                    className="light"
                    disabled={offset + pageSize >= total}
                    onClick={() => open(section, offset + pageSize)}
                  >
                    Próxima
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
          </>}
        </SectionBoundary>
        {edit?.kind === 'authenticator' ? (
          <Authenticator account={edit.row} request={request} close={() => { setEdit(undefined); open(section, offset) }} />
        ) : edit && (
          <Editor
            edit={edit}
            request={request}
            close={(status) => {
              setEdit(undefined)
              if (status) open(section, offset, status)
            }}
          />
        )}
      </main>
    </>
  )
}
export function App() {
  const [session, setSession] = useState<Session>()
  const [notice, setNotice] = useState('')
  const leave = useMemo(
    () => (reason: string) => {
      setSession(undefined)
      setNotice(reason)
    },
    [],
  )
  return session ? <Panel session={session} leave={leave} /> : <><EnvironmentBadge /><Login enter={setSession} notice={notice} /></>
}
