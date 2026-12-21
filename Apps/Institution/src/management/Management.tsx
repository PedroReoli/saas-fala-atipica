import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Dialog, Field, Notice } from '../../../shared/web'
import { ApiError } from '../../../shared/web/http'
import type { Client, Organization } from '../client'
import {
  createGroup,
  directoryView,
  groups,
  invite,
  members,
  remove,
  type Group,
  type Invitation,
  type Member,
  type Removal,
} from './ManagementModel'

type Props = { client: Client; org: Organization; section: 'Equipe' | 'Grupos'; leave: () => void }
type Action = { target: 'create' } | { target: 'invite'; group?: Group } | Removal
const labels = { owner: 'Titular', manager: 'Coordenação', pro: 'Profissional' }
const kinds = { group: 'Grupo', class: 'Turma' }

export function Management(props: Props) {
  return (
    <Directory
      key={JSON.stringify([props.org.id, props.org.role, props.client.user.id, props.section])}
      {...props}
    />
  )
}

function Directory({ client, org, section, leave }: Props) {
  const [rows, setRows] = useState<(Group | Member)[]>()
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')
  const [revision, reload] = useState(0)
  const [action, setAction] = useState<Action>()
  const [notice, setNotice] = useState('')
  const team = section === 'Equipe'
  const owner = org.role === 'owner'
  const manage = org.role !== 'pro'

  useEffect(() => {
    let active = true
    const task = team ? members(client, org) : groups(client, org)
    task
      .then((items) => {
        if (active) setRows(items)
      })
      .catch((cause) => {
        if (!active) return
        setRows(undefined)
        setError(
          cause instanceof ApiError && [401, 403, 404].includes(cause.status)
            ? 'O vínculo não está disponível. Confira seu acesso à instituição.'
            : 'Não foi possível conferir a lista. Tente novamente.',
        )
      })
    return () => {
      active = false
    }
  }, [client, org, team, revision])

  function refresh(message = '') {
    setAction(undefined)
    setRows(undefined)
    setFilter('')
    setCategory('')
    setNotice(message)
    setError('')
    reload((value) => value + 1)
  }

  if (error)
    return (
      <Notice state="error" onRetry={() => refresh()}>
        {error}
      </Notice>
    )
  if (!rows) return <Notice state="loading" />

  const { totals, names: counts, matches: filtered } = directoryView(rows, filter, category)
  const searching = !!(category || filter.trim())
  return (
    <section className="stack panel">
      <div className="row">
        <h2>{team ? 'Equipe' : 'Grupos e turmas'}</h2>
        {team && owner && <Button onClick={() => setAction({ target: 'invite' })}>Convidar para a equipe</Button>}
        {!team && manage && <Button onClick={() => setAction({ target: 'create' })}>Criar grupo ou turma</Button>}
        <Button variant="secondary" onClick={() => refresh()}>
          Atualizar
        </Button>
      </div>
      <p className="muted">
        {team
          ? 'O vínculo com a instituição não dá acesso a prontuários individuais.'
          : 'A família decide se aceita o convite. Os nomes das crianças ficam fora desta lista.'}
      </p>
      {notice && <Notice state="success">{notice}</Notice>}
      {rows.length > 0 && (
        <>
          <div className="columns">
            <Field label={team ? 'Buscar integrante' : 'Buscar grupo ou turma'}>
              <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </Field>
            <Field label={team ? 'Filtrar por função' : 'Filtrar por categoria'}>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Todas ({rows.length})</option>
                {Object.entries(team ? labels : kinds).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label} ({totals.get(key) ?? 0})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="row between">
            <span role="status">
              {filtered.length} de {rows.length} {team ? 'integrantes da equipe' : 'grupos e turmas em atividade'}
            </span>
            {searching && (
              <Button
                variant="secondary"
                onClick={() => {
                  setFilter('')
                  setCategory('')
                }}
              >
                Limpar filtros
              </Button>
            )}
          </div>
        </>
      )}
      {!filtered.length && (
        <Notice state="empty">
          {searching
            ? 'Nenhum resultado para esses filtros.'
            : manage
              ? 'Crie um grupo ou uma turma para convidar famílias. Cada responsável decide se quer participar.'
              : 'A coordenação ainda não criou grupos ou turmas.'}
        </Notice>
      )}
      <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {filtered.map((row) => {
          const self = row.id === client.user.id
          const name = 'role' in row && (counts.get(row.name) ?? 0) > 1 ? row.name + ' · ' + row.id : row.name
          return (
            <li key={row.id} className="row">
              <div style={{ flex: '1 1 12rem', minWidth: 0 }}>
                <strong>
                  {name}
                  {'role' in row && self && ' (você)'}
                </strong>{' '}
                <span className="tag">{'role' in row ? labels[row.role] : kinds[row.kind]}</span>
              </div>
              {'role' in row
                ? row.role !== 'owner' &&
                  (owner || self) && (
                    <Button
                      variant="secondary"
                      aria-label={self ? 'Sair da instituição' : 'Revogar acesso de ' + name}
                      onClick={() => setAction({ target: 'member', member: { ...row, name } })}
                    >
                      {self ? 'Sair da instituição' : 'Revogar acesso'}
                    </Button>
                  )
                : manage && (
                    <>
                      <Button
                        variant="secondary"
                        aria-label={'Convidar família para ' + row.name}
                        onClick={() => setAction({ target: 'invite', group: row })}
                      >
                        Convidar família
                      </Button>
                      <Button
                        variant="secondary"
                        aria-label={'Encerrar ' + row.name}
                        onClick={() => setAction({ target: 'group', group: row })}
                      >
                        Encerrar
                      </Button>
                    </>
                  )}
            </li>
          )
        })}
      </ul>
      {action && (
        <ManagementDialog
          action={action}
          client={client}
          org={org}
          leave={leave}
          refresh={refresh}
          close={() => setAction(undefined)}
        />
      )}
    </section>
  )
}

type DialogProps = Pick<Props, 'client' | 'org' | 'leave'> & {
  action: Action
  refresh: (message?: string) => void
  close: () => void
}

function ManagementDialog({ client, org, leave, action, refresh, close }: DialogProps) {
  const [receipt, setReceipt] = useState<Invitation>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'manager' | 'pro'>('pro')
  const [kind, setKind] = useState<'group' | 'class'>('group')
  const lock = useRef(false)
  const mounted = useRef(true)
  const self = action.target === 'member' && action.member.id === client.user.id
  const title =
    action.target === 'invite'
      ? action.group
        ? 'Convidar família'
        : 'Convidar para a equipe'
      : action.target === 'create'
        ? 'Criar grupo ou turma'
        : action.target === 'group'
          ? 'Encerrar ' + kinds[action.group.kind].toLowerCase()
          : self
            ? 'Sair da instituição'
            : 'Revogar acesso'

  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || receipt) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      if (action.target === 'invite') {
        const result = await invite(
          client,
          org,
          action.group ? { email, role: 'tutor', groupId: action.group.id } : { email, role },
        )
        if (mounted.current) setReceipt(result)
      } else if (action.target === 'create') {
        const result = await createGroup(client, org, { name, kind })
        if (mounted.current) refresh(result.name + (kind === 'class' ? ' foi criada.' : ' foi criado.'))
      } else {
        await remove(client, org, action)
        if (!mounted.current) return
        if (self) leave()
        else refresh(action.target === 'member' ? 'Acesso revogado.' : 'Encerramento confirmado.')
      }
    } catch (cause) {
      if (!mounted.current) return
      const status = cause instanceof ApiError ? cause.status : 0
      if (status === 401 || status === 403) leave()
      else if (status === 404 && action.target === 'invite')
        setError('Confira a instituição, o e-mail e a função da conta convidada.')
      else if (status === 409)
        setError(
          action.target === 'create'
            ? 'Já existe um grupo ou turma com esse nome.'
            : 'A conta já tem vínculo ativo.',
        )
      else if (status === 400) setError('Confira os campos e tente novamente.')
      else setError('Não foi possível confirmar a operação. Feche e atualize a lista antes de repetir.')
    } finally {
      lock.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <Dialog
      open
      title={receipt ? 'Convite criado' : title}
      onClose={() => {
        if (!lock.current) close()
      }}
    >
      <p className="muted">{org.name}</p>
      {receipt ? (
        <div className="stack">
          <p>
            Entregue este código somente à pessoa com a conta <strong>{email.trim()}</strong>.
          </p>
          <code style={{ overflowWrap: 'anywhere', userSelect: 'all' }}>{receipt.code}</code>
          <p>
            Uso único até {new Date(receipt.expiresAt).toLocaleString('pt-BR')}. O código ficará oculto ao fechar.
          </p>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          {action.target === 'create' && (
            <>
              <Field label="Tipo">
                <select
                  value={kind}
                  disabled={busy}
                  onChange={(event) => setKind(event.target.value === 'class' ? 'class' : 'group')}
                >
                  <option value="group">Grupo</option>
                  <option value="class">Turma</option>
                </select>
              </Field>
              <Field label="Nome" hint="Use um nome coletivo, sem dados pessoais.">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  disabled={busy}
                  maxLength={120}
                />
              </Field>
            </>
          )}
          {action.target === 'invite' && (
            <>
              {action.group ? (
                <p>
                  O responsável poderá autorizar a participação em <strong>{action.group.name}</strong>.
                </p>
              ) : (
                <Field label="Função na equipe">
                  <select
                    disabled={busy}
                    value={role}
                    onChange={(e) => setRole(e.target.value === 'manager' ? 'manager' : 'pro')}
                  >
                    <option value="pro">Profissional · consulta</option>
                    <option value="manager">Coordenação · gerencia grupos</option>
                  </select>
                </Field>
              )}
              <Field
                label="E-mail da conta convidada"
                hint="A conta precisa existir. O código pessoal vale por 24 horas."
              >
                <input
                  required
                  type="email"
                  value={email}
                  disabled={busy}
                  autoComplete="off"
                  maxLength={254}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
            </>
          )}
          {action.target === 'group' && (
            <p>
              Encerrar <strong>{action.group.name}</strong>? As matrículas e os convites pendentes desta atividade
              serão encerrados. O histórico será preservado.
            </p>
          )}
          {action.target === 'member' && (
            <p>
              {self ? (
                'Você perderá o acesso a esta instituição.'
              ) : (
                <>
                  <strong>{action.member.name}</strong> perderá o acesso à equipe e aos grupos desta instituição.
                </>
              )}
            </p>
          )}
          {!!error && <Notice state="error">{error}</Notice>}
          <Button
            type="submit"
            busy={busy}
            variant={action.target === 'member' || action.target === 'group' ? 'danger' : 'primary'}
            disabled={action.target === 'create' ? !name.trim() : action.target === 'invite' && !email.trim()}
          >
            {action.target === 'invite'
              ? 'Gerar código de convite'
              : action.target === 'create'
                ? 'Criar ' + kinds[kind].toLowerCase()
                : action.target === 'group'
                  ? 'Confirmar encerramento'
                  : self
                    ? 'Confirmar saída'
                    : 'Confirmar revogação'}
          </Button>
        </form>
      )}
    </Dialog>
  )
}
