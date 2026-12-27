import { Diagnostics } from './Diagnostics'
import { ChangeLog } from './ChangeLog'
import { Releases } from './Releases'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'

const count = z.int().nonnegative()
const control = z.strictObject({
  policy: z.strictObject({
    revision: count,
    startsAt: count.nullable(),
    endsAt: count.nullable(),
    retentionDays: count.nullable(),
  }),
  apiVersion: z.string(),
  schema: count,
  cpuMs: count,
  rss: count,
  freeBytes: count.nullable(),
  uptime: count,
  backupAt: z.iso.datetime().nullable(),
  sessions: count,
  admins: count,
  eligible: count,
  open: count,
  requiresOtp: z.boolean(),
  incidents: z.array(
    z.strictObject({
      id: z.uuid(),
      category: z.string(),
      severity: z.string(),
      openedAt: z.iso.datetime(),
      closedAt: z.iso.datetime().nullable(),
      correlation: z.uuid().nullable(),
    }),
  ),
  disabled: z.array(z.strictObject({ proId: z.string(), feature: z.string() })),
  jobs: z.array(
    z.strictObject({
      kind: z.enum(['database', 'audit']),
      id: z.uuid(),
      state: z.enum(['queued', 'running', 'passed', 'failed']),
      at: z.iso.datetime(),
      count: count.nullable(),
    }),
  ),
  failures: z.array(
    z.strictObject({ requestId: z.uuid(), at: z.iso.datetime(), status: count, operation: z.string() }),
  ),
})
const categories: Record<string, string> = {
  privacy: 'Privacidade',
  availability: 'Disponibilidade',
  access: 'Acesso',
  backup: 'Backup',
  integrity: 'Integridade',
}
const features: Record<string, string> = {
  team: 'Conversas',
  studio: 'Estúdio de atividades',
  reports: 'Relatórios',
  'care-plan': 'Plano de cuidado',
}
const date = (value: number | string) => new Date(value).toLocaleString('pt-BR')
const mib = (bytes: number) => Math.round(bytes / 1048576).toLocaleString('pt-BR') + ' MiB'
type Action = { kind: string; [key: string]: unknown }

export function Control({ request }: { request: Request }) {
  const [snapshot, setSnapshot] = useState<{ data: z.infer<typeof control>; receivedAt: number }>()
  const data = snapshot?.data
  function show(value?: z.infer<typeof control>) {
    setSnapshot(value ? { data: value, receivedAt: Date.now() } : undefined)
  }
  const [error, fail] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [otp, code] = useState('')
  const [reload, refresh] = useState(0)
  useEffect(() => {
    let active = true
    void request('control', control)
      .then((row) => {
        if (active) show(row)
      })
      .catch((e) => {
        if (active) fail(e.message)
      })
    return () => {
      active = false
    }
  }, [request, reload])
  function reloadData() {
    fail('')
    show(undefined)
    refresh((n) => n + 1)
    setNotice('')
    code('')
  }
  async function change(action: Action, question: string) {
    if (!data || busy) return
    if (data.requiresOtp && !/^\d{6}$/.test(otp)) {
      fail('Informe um novo código do autenticador no topo da página.')
      return
    }
    if (!window.confirm(question)) return
    setBusy(true)
    fail('')
    setNotice('')
    try {
      show(await request('control', control, { revision: data.policy.revision, action, ...(otp && { otp }) }))
      setNotice('Alteração registrada na auditoria.')
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Atualize antes de repetir a operação.')
    } finally {
      code('')
      setBusy(false)
    }
  }
  function form(build: (fields: FormData) => Action, question: string) {
    return (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      try {
        void change(build(new FormData(event.currentTarget)), question)
      } catch {
        fail('Revise os campos e horários.')
      }
    }
  }
  const policy = data?.policy
  return (
    <section className="control-center">
      <div className="actions">
        <h2>Central de operações</h2>
        <button className="light" disabled={busy} onClick={reloadData}>
          Atualizar central
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!data && !error && <p role="status">Consultando o serviço…</p>}
      {data && policy && (
        <>
          <Diagnostics signals={data} receivedAt={snapshot.receivedAt} />
          <div className="stats">
            <article>
              API v{data.apiVersion} · banco {data.schema}
              <strong>{Math.floor(data.uptime / 60)} min</strong>desde a inicialização
            </article>
            <article>
              Memória do processo<strong>{mib(data.rss)}</strong>CPU acumulada{' '}
              {(data.cpuMs / 1000).toFixed(1)} s
            </article>
            <article>
              Espaço livre no volume do banco
              <strong>{data.freeBytes === null ? 'Indisponível' : mib(data.freeBytes)}</strong>
            </article>
            <article>
              Sessões ativas<strong>{data.sessions}</strong>
              {data.admins} administrativas adicionais
            </article>
            <article>
              Incidentes abertos<strong>{data.open}</strong>
            </article>
            <article>
              Última cópia diária verificada
              <strong>{data.backupAt ? date(data.backupAt) : 'Sem sinal'}</strong>
            </article>
          </div>
          {data.requiresOtp && (
            <label>
              Código novo do administrador para confirmar alterações
              <input
                value={otp}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                onChange={(e) => code(e.target.value)}
              />
            </label>
          )}
          <details className="card" open>
            <summary>Incidentes e falhas recentes</summary>
            <form
              onSubmit={form(
                (f) => ({
                  kind: 'incident',
                  category: f.get('category'),
                  severity: f.get('severity'),
                  correlation: f.get('correlation') || null,
                }),
                'Abrir incidente para acompanhamento?',
              )}
            >
              <label>
                Categoria
                <select name="category">
                  {Object.entries(categories).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Gravidade
                <select name="severity">
                  <option value="warning">Atenção</option>
                  <option value="critical">Crítica</option>
                </select>
              </label>
              <label>
                ID da requisição (opcional)
                <input name="correlation" placeholder="UUID" maxLength={36} />
              </label>
              <button disabled={busy}>Abrir incidente</button>
            </form>
            {data.incidents.map((i) => (
              <div className="actions" key={i.id}>
                <p>
                  {date(i.openedAt)} · {categories[i.category]} ·{' '}
                  {i.severity === 'critical' ? 'Crítica' : 'Atenção'} {i.correlation}
                </p>
                {i.closedAt ? (
                  <span>Encerrado em {date(i.closedAt)}</span>
                ) : (
                  <button
                    disabled={busy}
                    className="light"
                    onClick={() => change({ kind: 'resolve', id: i.id }, 'Encerrar este incidente?')}
                  >
                    Resolver
                  </button>
                )}
              </div>
            ))}
            <h3>Últimos erros do servidor</h3>
            {!data.failures.length && <p>Nenhuma falha registrada neste processo.</p>}
            {data.failures.map((f) => (
              <p key={f.requestId}>
                {date(f.at)} · {f.status} · {f.operation} · {f.requestId}
              </p>
            ))}
          </details>
          <Releases key={"release"+policy.revision} {...{request,busy,change}} />
          <ChangeLog key={"history"+policy.revision} request={request} />
          <details className="card">
            <summary>Fila de verificações</summary>
            <p>
              Atualize a central para conferir os resultados. A verificação da trilha confere a sequência e as
              travas locais. A conferência dos lotes assinados permanece separada.
            </p>
            <div className="actions">
              <button
                disabled={busy}
                onClick={() =>
                  change(
                    { kind: 'inspect', check: 'database' },
                    'Verificar integridade e referências do banco?',
                  )
                }
              >
                Verificar banco
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  change({ kind: 'inspect', check: 'audit' }, 'Conferir sequência e travas da auditoria?')
                }
              >
                Verificar trilha
              </button>
            </div>
            {data.jobs.map((job) => (
              <p key={job.id}>
                {date(job.at)} · {job.kind === 'audit' ? 'Auditoria' : 'Banco'} ·{' '}
                {
                  { passed: 'Verificado', failed: 'Falha', queued: 'Na fila', running: 'Em execução' }[
                    job.state
                  ]
                }{' '}
                {job.count !== null && ' · ' + job.count + (job.kind === 'audit' ? ' eventos' : ' migrações')}
              </p>
            ))}
          </details>
          <details className="card">
            <summary>Desativação definitiva de conta adulta</summary>
            <p>
              Exige conta bloqueada, pedido de exclusão respondido, sem vínculos ativos, faturas abertas ou
              licença em uso. Substitui nome e e-mail e remove credenciais. Prontuários, mensagens, auditoria
              e cópias permanecem sujeitos a análise separada.
            </p>
            <form
              onSubmit={form(
                (f) => ({
                  kind: 'redact',
                  requestId: f.get('ticket'),
                  userId: f.get('account'),
                  confirmed: true,
                }),
                'Confirma que a exclusão dos identificadores foi aprovada? Esta ação não pode ser desfeita.',
              )}
            >
              <label>
                Protocolo de exclusão
                <input name="ticket" required />
              </label>
              <label>
                Conta bloqueada
                <input name="account" required />
              </label>
              <button disabled={busy}>Remover identificadores da conta</button>
            </form>
          </details>
          <details className="card">
            <summary>Manutenção programada</summary>
            <p>Intervalo máximo de 24 horas no fuso deste navegador. A administração permanece disponível.</p>
            {policy.startsAt !== null && policy.endsAt !== null && (
              <p>
                {date(policy.startsAt)} a {date(policy.endsAt)}{' '}
                <button
                  disabled={busy}
                  onClick={() => change({ kind: 'cancel' }, 'Remover a janela de manutenção?')}
                >
                  Cancelar janela
                </button>
              </p>
            )}
            <form
              onSubmit={form(
                (f) => ({
                  kind: 'schedule',
                  start: new Date(String(f.get('start'))).toISOString(),
                  end: new Date(String(f.get('end'))).toISOString(),
                }),
                'Substituir a janela de manutenção e interromper os atendimentos neste horário?',
              )}
            >
              <label>
                Início
                <input name="start" type="datetime-local" required />
              </label>
              <label>
                Término
                <input name="end" type="datetime-local" required />
              </label>
              <button disabled={busy}>Agendar manutenção</button>
            </form>
          </details>
          <details className="card">
            <summary>Sessões e recursos por licença</summary>
            <form
              onSubmit={form(
                (f) => ({ kind: 'revoke', userId: f.get('id') }),
                'Encerrar todas as sessões desta conta?',
              )}
            >
              <label>
                ID da conta
                <input name="id" required maxLength={128} />
              </label>
              <button disabled={busy}>Encerrar sessões</button>
            </form>
            <form
              onSubmit={form(
                (f) => ({
                  kind: 'switch',
                  proId: f.get('pro'),
                  feature: f.get('feature'),
                  enabled: f.get('enabled') === 'yes',
                }),
                'Aplicar a alteração a esta licença profissional?',
              )}
            >
              <label>
                ID profissional
                <input name="pro" required maxLength={128} />
              </label>
              <label>
                Recurso
                <select name="feature">
                  {Object.entries(features).map(([key, name]) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Acesso
                <select name="enabled">
                  <option value="no">Suspender</option>
                  <option value="yes">Restabelecer</option>
                </select>
              </label>
              <button disabled={busy}>Aplicar à licença</button>
            </form>
            <p>
              Até 50 restrições, em ordem de identificador. Suspender o acesso do profissional preserva as
              publicações anteriores.
            </p>
            {data.disabled.map((d) => (
              <p key={d.proId + d.feature}>
                {d.proId} · {features[d.feature]}{' '}
                <button
                  disabled={busy}
                  onClick={() => change({ kind: 'switch', ...d, enabled: true }, 'Reativar este recurso na licença?')}
                >
                  Reativar {features[d.feature]} para {d.proId}
                </button>
              </p>
            ))}
          </details>
          <details className="card">
            <summary>Retenção de conversas encerradas</summary>
            <p>
              Prazo vigente · {policy.retentionDays === null ? 'indefinido' : policy.retentionDays + ' dias'}.
              A mudança de prazo não exclui mensagens. Mantenha indefinido até a aprovação da política.
            </p>
            <form
              key={policy.revision}
              onSubmit={form(
                (f) => ({ kind: 'retention', days: Number(f.get('days')) || null }),
                'Confirmar o prazo aprovado para conversas encerradas?',
              )}
            >
              <label>
                Dias após encerramento
                <input
                  name="days"
                  type="number"
                  min={1}
                  max={36500}
                  placeholder="Indefinido"
                  defaultValue={policy.retentionDays ?? ''}
                />
              </label>
              <button disabled={busy}>Salvar prazo</button>
            </form>
            <p>{data.eligible} mensagens elegíveis. As cópias de segurança seguem sua própria retenção.</p>
            <button
              disabled={busy || !data.eligible}
              onClick={() =>
                change(
                  { kind: 'purge', expected: data.eligible, confirmed: true },
                  'Confirma a autorização e a ausência de obrigação de guarda? Excluir permanentemente até 500 mensagens elegíveis?',
                )
              }
            >
              Excluir lote elegível
            </button>
          </details>
        </>
      )}
    </section>
  )
}
