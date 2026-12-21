import { useEffect, useState, type FormEvent } from 'react'
import { z } from 'zod'
import { price, money, type Request } from '../model'

const stages = ['lead', 'proposal', 'contract', 'renewal', 'closed'] as const
type Stage = (typeof stages)[number]
const names = {
  lead: 'Interesse',
  proposal: 'Proposta',
  contract: 'Contrato',
  renewal: 'Renovação',
  closed: 'Encerramento',
}
const moves: Record<Stage, Stage[]> = {
  lead: ['proposal', 'lead', 'closed'],
  proposal: ['contract', 'proposal', 'closed'],
  contract: ['renewal', 'closed'],
  renewal: ['renewal', 'closed'],
  closed: ['lead'],
}
const segments = { pro: 'Profissional', institution: 'Instituição', sponsor: 'Patrocinador' }
const reasons = { price: 'Preço', fit: 'Necessidades', timing: 'Momento', other: 'Outro' }
const categories = { hosting: 'Infraestrutura', team: 'Equipe', marketing: 'Marketing', other: 'Outro' }
const revision = z.strictObject({
  version: z.int(),
  stage: z.enum(stages),
  amount: z.int(),
  nextDate: z.iso.date(),
  changedAt: z.iso.datetime(),
  reason: z.enum(['price', 'fit', 'timing', 'other']).nullable(),
})
const record = revision.extend({
  id: z.uuid(),
  email: z.email(),
  segment: z.enum(['pro', 'institution', 'sponsor']),
})
const pipeline = z.strictObject({
  items: record.array(),
  counts: z.array(z.strictObject({ stage: z.enum(stages), count: z.int() })),
  total: z.int(),
})
const expenses = z.strictObject({
  received: z.int(),
  expenses: z.int(),
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      amount: z.int(),
      paidOn: z.iso.date(),
      category: z.enum(['hosting', 'team', 'marketing', 'other']),
      voided: z.boolean(),
    }),
  ),
})
const receipt = z.strictObject({ id: z.uuid() })
const options = (source: Record<string, string>) =>
  Object.entries(source).map(([k, name]) => (
    <option key={k} value={k}>
      {name}
    </option>
  ))
const format = (date: string) => date.split('-').reverse().join('/')
const today = () => new Date().toISOString().slice(0, 10)
type Row = z.infer<typeof record>
type Props = { request: Request }
function useListing<T>(request: Request, path: string, schema: z.ZodType<T>) {
  const [state, set] = useState<{ path: string; data?: T; error?: string }>()
  const [version, refresh] = useState(0)
  useEffect(() => {
    let active = true
    request(path, schema)
      .then((data) => {
        if (active) set({ path, data })
      })
      .catch((e) => {
        if (active) set({ path, error: e.message })
      })
    return () => {
      active = false
    }
  }, [request, path, schema, version])
  const current = state?.path === path ? state : undefined
  return {
    data: current?.data,
    status: !current ? (
      <p role="status">Consultando…</p>
    ) : current.error ? (
      <p role="alert">{current.error}</p>
    ) : null,
    reload: () => {
      set(undefined)
      refresh((v) => v + 1)
    },
  }
}
function Pager({ offset, move, next }: { offset: number; move: (n: number) => void; next: boolean }) {
  return (
    <div className="actions">
      <button className="light" disabled={!offset} onClick={() => move(offset - 20)}>
        Anterior
      </button>
      <span>Página {offset / 20 + 1}</span>
      <button className="light" disabled={!next} onClick={() => move(offset + 20)}>
        Próxima
      </button>
    </div>
  )
}
const history = z.strictObject({ items: revision.array() })
function Negotiation({ request, row, finish }: { row?: Row; finish: (message: string) => void } & Props) {
  const [stage, select] = useState<Stage>(row ? moves[row.stage][0] : 'lead')
  const [busy, lock] = useState(false)
  const [error, report] = useState('')
  const [id] = useState(() => row?.id ?? crypto.randomUUID())
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    lock(true)
    report('')
    try {
      const body = row
        ? {
            id,
            version: row.version,
            stage,
            amount:
              stage === 'closed' ? row.amount : stage === 'lead' ? 0 : price(String(form.get('amount'))),
            reason: form.get('reason'),
            nextDate: form.get('date'),
          }
        : {
            id,
            email: form.get('email'),
            segment: form.get('segment'),
            version: 0,
            nextDate: form.get('date'),
          }
      const saved = await request('commercial', record, body)
      if (saved.id !== id || saved.stage !== stage) throw Error('Confira o histórico antes de repetir.')
      finish('Etapa registrada · ' + names[stage] + ' · ' + saved.email + '.')
    } catch (e) {
      report(e instanceof Error ? e.message : 'Falha ao registrar.')
    } finally {
      lock(false)
    }
  }
  return (
    <>
      <h3>{row ? row.email + ' · ' + segments[row.segment] : 'Novo contato'}</h3>
      <form onSubmit={save}>
        {row ? (
          <label>
            Próxima etapa
            <select value={stage} onChange={(e) => select(z.enum(stages).parse(e.target.value))}>
              {moves[row.stage].map((key) => (
                <option key={key} value={key}>
                  {names[key]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label>
              Contato comercial
              <input name="email" type="email" maxLength={254} required />
            </label>
            <label>
              Segmento<select name="segment">{options(segments)}</select>
            </label>
          </>
        )}
        {stage === 'closed' ? (
          <label>
            Motivo
            <select name="reason" required>
              <option value="">Escolha</option>
              {options(reasons)}
            </select>
          </label>
        ) : (
          stage !== 'lead' && (
            <label>
              Mensalidade negociada (R$)
              <input
                name="amount"
                inputMode="decimal"
                required
                defaultValue={((row?.amount ?? 0) / 100).toFixed(2)}
              />
            </label>
          )
        )}
        <label>
          {stage === 'closed'
            ? 'Data de encerramento'
            : stage === 'proposal'
              ? 'Validade da proposta'
              : stage === 'lead'
                ? 'Próximo contato'
                : 'Vencimento'}
          <input
            type="date"
            name="date"
            required
            defaultValue={today()}
            min={stage === 'renewal' ? row?.nextDate : undefined}
          />
        </label>
        {stage === 'renewal' && row && <p>Use uma data posterior a {format(row.nextDate)}.</p>}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>
            Registrar etapa
          </button>
          <button type="button" disabled={busy} className="light" onClick={() => finish('')}>
            Voltar ao funil
          </button>
        </div>
      </form>
      {row && <Timeline request={request} id={row.id} />}
    </>
  )
}
function Timeline({ request, id }: Props & { id: string }) {
  const [offset, move] = useState(0)
  const { status, data, reload } = useListing(
    request,
    'commercial/' + id + '/history?offset=' + offset,
    history,
  )
  return (
    <>
      <h3>Histórico</h3>
      {status}
      <button className="light" onClick={reload}>
        Recarregar histórico
      </button>
      {data && (
        <>
          {data.items.map((r) => (
            <article key={r.version}>
              <strong>
                {names[r.stage]} · {money(r.amount)}
              </strong>
              <p>
                {new Date(r.changedAt).toLocaleString('pt-BR')} · Data informada {format(r.nextDate)}{' '}
                {r.reason && reasons[r.reason]}
              </p>
            </article>
          ))}
          <Pager {...{ offset, move }} next={data.items.length === 20} />
        </>
      )}
    </>
  )
}
function Costs({ request }: Props) {
  const [month, change] = useState(today().slice(0, 7))
  const [offset, move] = useState(0)
  const [busy, lock] = useState(false)
  const [message, notify] = useState('')
  const [id, renew] = useState(() => crypto.randomUUID())
  const { data, status, reload } = useListing(
    request,
    'commercial/costs?month=' + month + '&offset=' + offset,
    expenses,
  )
  async function write(entry: string, form?: HTMLFormElement) {
    if (busy || (!form && !confirm('Estornar este lançamento? O registro será mantido.'))) return
    lock(true)
    notify('')
    try {
      const values = form && new FormData(form)
      const body = values
        ? {
            id: entry,
            category: values.get('category'),
            paidOn: values.get('paidOn'),
            amount: price(String(values.get('amount'))),
          }
        : { id: entry, void: true }
      if (values && (!body.amount || String(body.paidOn).slice(0, 7) !== month))
        throw Error('Confira o mês selecionado e informe um valor positivo.')
      const saved = await request('commercial/costs', receipt, body)
      if (saved.id !== entry) throw Error('Verifique o lançamento antes de repetir.')
      if (form) {
        renew(crypto.randomUUID())
        form.reset()
      }
      notify(form ? 'Custo registrado.' : 'Estorno registrado.')
      move(0)
      reload()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Confira os lançamentos.')
    } finally {
      lock(false)
    }
  }
  return (
    <>
      <h3>Caixa mensal · UTC</h3>
      <p>
        Somente faturas PRO baixadas manualmente e custos registrados. Não inclui contratos sem baixa nem
        recebimentos de patrocinadores.
      </p>
      <div className="actions">
        <label>
          Competência
          <input
            type="month"
            value={month}
            disabled={busy}
            onChange={(e) => {
              if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)) {
                change(e.target.value)
                move(0)
                notify('')
              }
            }}
          />
        </label>
        <button className="light" onClick={reload}>
          Atualizar caixa
        </button>
      </div>
      {status}
      {message && <p role="status">{message}</p>}
      {data && (
        <>
          <p>
            <strong>
              Recebimentos {money(data.received)} · Custos {money(data.expenses)} · Saldo parcial{' '}
              {money(data.received - data.expenses)}
            </strong>
          </p>
          <form
            key={month}
            onSubmit={(e) => {
              e.preventDefault()
              void write(id, e.currentTarget)
            }}
          >
            <label>
              Categoria<select name="category">{options(categories)}</select>
            </label>
            <label>
              Data da despesa
              <input
                name="paidOn"
                required
                type="date"
                defaultValue={today().startsWith(month) ? today() : month + '-01'}
              />
            </label>
            <label>
              Custo (R$)
              <input name="amount" inputMode="decimal" required />
            </label>
            <button disabled={busy}>Registrar custo</button>
          </form>
          {!data.items.length && <p>Sem lançamentos nesta página.</p>}
          {data.items.map((item) => (
            <article key={item.id} className="actions">
              {format(item.paidOn)} · {categories[item.category]} · {money(item.amount)}{' '}
              {item.voided ? (
                'Estornado'
              ) : (
                <button className="light" disabled={busy} onClick={() => void write(item.id)}>
                  Estornar
                </button>
              )}
            </article>
          ))}
          <Pager {...{ offset, move }} next={data.items.length === 20} />
        </>
      )}
    </>
  )
}
export function Commercial({ request }: Props) {
  const [stage, filter] = useState('')
  const [offset, move] = useState(0)
  const [edit, open] = useState<Row | 'new' | 'costs'>()
  const [message, notify] = useState('')
  const { status, data, reload } = useListing(
    request,
    'commercial?offset=' + offset + (stage ? '&stage=' + stage : ''),
    pipeline,
  )
  return (
    <section className="card">
      <h2>Comercial</h2>
      {edit === 'costs' ? (
        <>
          <button className="light" onClick={() => open(undefined)}>
            Voltar ao funil
          </button>
          <Costs request={request} />
        </>
      ) : (
        <>
          <p>
            Registro interno de contatos e acordos. Nenhum envio, cobrança ou ativação de licença. Use somente
            dados comerciais.
          </p>
          {edit ? (
            <Negotiation
              request={request}
              row={edit === 'new' ? undefined : edit}
              finish={(msg) => {
                notify(msg)
                open(undefined)
                reload()
                move(0)
                filter('')
              }}
            />
          ) : (
            <>
              <div className="actions">
                <button onClick={() => open('new')}>Novo contato</button>
                <button className="light" onClick={() => open('costs')}>
                  Custos e recebimentos
                </button>
                <button className="light" onClick={reload}>
                  Atualizar funil
                </button>
              </div>
              <label>
                Etapa
                <select
                  value={stage}
                  onChange={(e) => {
                    filter(e.target.value)
                    move(0)
                  }}
                >
                  <option value="">Todas</option>
                  {options(names)}
                </select>
              </label>
              {message && <p role="status">{message}</p>}
              {status}
              {data && (
                <>
                  <p>
                    {stages
                      .map((s) => names[s] + ' · ' + (data.counts.find((c) => c.stage === s)?.count ?? 0))
                      .join(' | ')}
                  </p>
                  {!data.items.length && <p>Sem negociações nesta etapa.</p>}
                  {data.items.map((r) => (
                    <article key={r.id}>
                      <h3>
                        {r.email} · {segments[r.segment]}
                      </h3>
                      <p>
                        {names[r.stage]} · {money(r.amount)} · {format(r.nextDate)}{' '}
                        {r.reason && reasons[r.reason]}
                      </p>
                      <button className="light" onClick={() => open(r)}>
                        Negociação e histórico
                      </button>
                    </article>
                  ))}
                  <Pager {...{ offset, move }} next={offset + 20 < data.total} />
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}
