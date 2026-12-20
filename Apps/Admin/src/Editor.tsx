import { useEffect, useRef, useState } from 'react'
import {
  ticket,
  proLicense,
  type ProLicense,
  type Ticket,
  account,
  license,
  plans,
  price,
  roles,
  type Request,
  type Account,
  type License,
} from './model'
export type Edit =
  | { kind: 'pro'; row: ProLicense }
  | { kind: 'privacy'; row: Ticket }
  | { kind: 'create' }
  | { kind: 'block'; row: Account }
  | { kind: 'license'; row: License }
export function Editor({
  edit,
  request,
  close,
}: {
  edit: Edit
  request: Request
  close: (result?: string) => void
}) {
  const el = useRef<HTMLDialogElement>(null)
  const [suspend, setSuspend] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    el.current?.showModal()
  }, [])
  async function submit(data: FormData) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (edit.kind === 'pro') {
        const { proId, version } = edit.row
        const expiresAt = suspend
          ? null
          : new Date(String(data.get('until')) + 'T23:59:59.999Z').toISOString()
        if (expiresAt && Date.parse(expiresAt) <= Date.now())
          throw Error('Escolha uma data de hoje em diante.')
        const status = suspend ? 'suspended' : 'active'
        const result = await request(
          'pro-licenses/' + encodeURIComponent(proId),
          proLicense,
          {
            version, status, expiresAt,
            ...(!suspend && { verification: data.get('verification'), monthlyCents: price(String(data.get('monthly'))) }),
          },
          'PUT',
        )
        if (
          result.proId !== proId ||
          result.status !== status ||
          result.expiresAt !== expiresAt ||
          result.version <= version
        )
          throw Error('Confira a licença na lista.')
        close(suspend ? 'Licença profissional suspensa.' : 'Licença profissional ativa.')
      } else if (edit.kind === 'privacy') {
        const action = edit.row.state === 'received' ? 'review' : 'answered'
        const saved = await request('privacy/' + edit.row.id, ticket, { action }, 'PATCH')
        if (saved.state !== action || saved.id !== edit.row.id) throw Error('Confira o protocolo na lista.')
        close('Protocolo atualizado.')
      } else if (edit.kind === 'create') {
        const body = Object.fromEntries(data)
        const saved = await request('accounts', account, body)
        if (saved.email.toLowerCase() !== String(body.email).trim().toLowerCase() || saved.role !== body.role)
          throw Error('Confira o cadastro na lista.')
        close('Conta cadastrada.')
      } else if (edit.kind === 'block') {
        const { id, blocked } = edit.row
        const result = await request(
          'accounts/' + encodeURIComponent(id),
          account,
          { blocked: !blocked },
          'PATCH',
        )
        if (result.id !== id || result.blocked === blocked) throw Error('Confira o acesso na lista.')
        close(blocked ? 'Acesso restaurado.' : 'Conta bloqueada e sessões encerradas.')
      } else {
        const { orgId, version } = edit.row
        const body = {
          plan: data.get('plan'),
          status: data.get('status'),
          monthlyCents: price(String(data.get('amount'))),
          expiresAt: new Date(String(data.get('until')) + 'T23:59:59.999Z').toISOString(),
          version,
        }
        if (body.status === 'active' && Date.parse(body.expiresAt) <= Date.now())
          throw Error('Para ativar, escolha uma data de hoje em diante.')
        const result = await request('licenses/' + encodeURIComponent(orgId), license, body, 'PATCH')
        if (
          result.orgId !== orgId ||
          result.version <= version ||
          result.monthlyCents !== body.monthlyCents ||
          result.plan !== body.plan ||
          result.status !== body.status ||
          result.expiresAt !== body.expiresAt
        )
          throw Error('Confira a licença na lista.')
        close('Licença atualizada.')
      }
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <dialog
      aria-labelledby="title"
      ref={el}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit(new FormData(e.currentTarget))
        }}
      >
        <h2 id="title">
          {edit.kind === 'pro'
            ? 'Licença profissional'
            : edit.kind === 'create'
              ? 'Nova conta'
              : edit.kind === 'privacy'
                ? 'Protocolo de privacidade'
                : edit.kind === 'license'
                  ? 'Licença de ' + edit.row.name
                  : edit.row.blocked
                    ? 'Restaurar acesso?'
                    : 'Bloquear acesso?'}
        </h2>
        {edit.kind === 'pro' ? (
          <>
            <p>
              {edit.row.name} · {edit.row.email}
            </p>
            <label>
              Decisão
              <select
                disabled={busy}
                value={suspend ? 'suspend' : 'activate'}
                onChange={(e) => setSuspend(e.target.value === 'suspend')}
              >
                <option value="activate">
                  {edit.row.status === 'active' ? 'Alterar validade' : 'Aprovar acesso'}
                </option>
                {edit.row.status !== 'suspended' && <option value="suspend">Suspender acesso</option>}
              </select>
            </label>
            {suspend ? (
              <p>
                Isso pode interromper o acompanhamento de famílias sem outro profissional com licença ativa.
              </p>
            ) : (
              <>
                <p>Confirme a identidade e a habilitação em canal privado. Não guarde imagens de documentos neste painel.</p>
                <label>
                  Habilitação conferida
                  <select name="verification" defaultValue="" required>
                    <option value="" disabled>Selecione o que verificou</option>
                    <option value="registry">Consultei o registro profissional</option>
                    <option value="education">Conferi formação para atuação sem conselho</option>
                  </select>
                </label>
                <label>
                  Mensalidade PRO em reais (0 para isenção)
                  <input name="monthly" inputMode="decimal" required
                    defaultValue={edit.row.monthlyCents === null ? '' : (edit.row.monthlyCents / 100).toFixed(2).replace('.', ',')} />
                </label>
                <label>
                  Válida até (fim do dia em UTC)
                  <input name="until" type="date" required defaultValue={edit.row.expiresAt?.slice(0, 10)} />
                </label>
              </>
            )}
          </>
        ) : edit.kind === 'create' ? (
          <>
            <label>
              Nome
              <input name="name" required maxLength={80} autoComplete="off" />
            </label>
            <label>
              E-mail
              <input name="email" type="email" required autoComplete="off" />
            </label>
            <label>
              Perfil
              <select name="role">
                {Object.entries(roles).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Senha inicial (mínimo de 12 caracteres)
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <small>Compartilhe o acesso por canal privado. A criação não estabelece vínculos.</small>
          </>
        ) : edit.kind === 'privacy' ? (
          <>
            <p>{edit.row.id}</p>
            {edit.row.state === 'received' ? (
              <p>Iniciar análise deste pedido?</p>
            ) : (
              <label>
                <input type="checkbox" style={{ width: 28 }} required />
                Confirmo que a resposta já foi entregue por canal privado após verificar a identidade. Esta
                ação apenas registra o atendimento.
              </label>
            )}
          </>
        ) : edit.kind === 'block' ? (
          <p>
            {edit.row.name} ({edit.row.email}){' '}
            {edit.row.blocked
              ? 'poderá entrar novamente.'
              : 'perderá o acesso e precisará entrar novamente após o desbloqueio.'}
          </p>
        ) : (
          <>
            <label>
              Plano
              <select name="plan" defaultValue={edit.row.plan}>
                {Object.entries(plans).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mensalidade em reais
              <input
                name="amount"
                inputMode="decimal"
                defaultValue={(edit.row.monthlyCents / 100).toFixed(2).replace('.', ',')}
                required
              />
            </label>
            <label>
              Válida até (fim do dia em UTC)
              <input name="until" type="date" required defaultValue={edit.row.expiresAt?.slice(0, 10)} />
            </label>
            <label>
              Situação
              <select name="status" defaultValue={edit.row.status === 'suspended' ? 'suspended' : 'active'}>
                <option value="active">Ativa</option>
                <option value="suspended">Suspensa</option>
              </select>
            </label>
            <small>Registro comercial. Não gera cobranças nem altera o acesso clínico.</small>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="light" disabled={busy} onClick={() => close()}>
            Cancelar
          </button>
          <button disabled={busy}>{busy ? 'Salvando…' : 'Confirmar'}</button>
        </div>
      </form>
    </dialog>
  )
}
