import { SponsorPortal } from '../dashboard/SponsorPortal'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Notice, Field } from '../../../shared/web'
import { message, organization, pages, person, type Organization, type Client } from '../client'

const preview = z.strictObject({
  name: z.string(),
  role: z.enum(['manager', 'pro', 'tutor']),
  groupName: z.string().nullable(),
})
const enrollment = person.extend({ groupName: z.string() })
type Props = { client: Client; select: (org: Organization) => void }
export function Directory({ client, select }: Props) {
  const tutor = client.user.role === 'tutor'
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [children, setChildren] = useState<z.infer<typeof person>[]>([])
  const [id, setId] = useState('')
  const [code, setCode] = useState('')
  const [scope, setScope] = useState<z.infer<typeof preview>>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reload, refresh] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    setLoading(true)
    async function load() {
      if (tutor) {
        const people = await pages(client, '/children', person)
        if (active) setChildren(people)
      } else {
        const list = await pages(client, '/organizations', organization)
        if (active) setOrgs(list)
      }
    }
    load()
      .catch((e) => {
        if (active) {
          setOrgs([])
          setChildren([])
          setId('')
          setError(message(e))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [client, reload, tutor])
  async function perform(task: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      await task()
    } catch (e) {
      setError(message(e))
      setScope(undefined)
    } finally {
      setBusy(false)
    }
  }
  async function create(name: string) {
    const data = await client.request('/organizations', 'POST', { name: name.trim() })
    select(organization.parse(data))
  }
  async function review() {
    const data = await client.request('/organization-invitations/preview', 'POST', { code })
    const invite = preview.parse(data)
    if (invite.role !== client.user.role) throw Error()
    setScope(invite)
  }
  async function accept() {
    const response = await client.request(
      '/organization-invitations/accept',
      'POST',
      tutor ? { code, childId: id } : { code },
    )
    z.strictObject({ accepted: z.literal(true) }).parse(response)
    setScope(undefined)
    setCode('')
    setSuccess('Vínculo confirmado.')
    refresh((n) => n + 1)
  }
  const child = children.find((c) => c.id === id)
  return (
    <>
      <h1>{tutor ? 'Autorizações da família' : 'Suas instituições'}</h1>
      {client.user.role === 'manager' && <SponsorPortal client={client} />}
      {error && (
        <Notice
          state="error"
          onRetry={() => {
            setError('')
            refresh((n) => n + 1)
          }}
        >
          {error}
        </Notice>
      )}
      {success && <Notice state="success">{success}</Notice>}
      <div className="columns">
        <section className="panel stack">
          {loading ? (
            <Notice state="loading" />
          ) : tutor && !children.length && !error ? (
            <Notice state="empty">
              Antes de matricular a criança, aceite no Tutors o convite de um profissional com licença ativa.
              Se já aceitou, confira o vínculo com a equipe.
            </Notice>
          ) : tutor ? (
            <>
              <Field label="Criança">
                <select
                  value={id}
                  disabled={busy}
                  onChange={(e) => {
                    setId(e.target.value)
                    setScope(undefined)
                    setSuccess('')
                  }}
                >
                  <option value="">Escolha um perfil</option>
                  {children.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              {child && <Enrollments key={id + '-' + reload} client={client} child={child} />}
            </>
          ) : (
            <>
              <h2>Escolha onde trabalhar</h2>
              {!orgs.length && (
                <Notice state="empty">
                  Você ainda não participa de uma instituição. Revise o convite recebido.
                </Notice>
              )}
              {orgs.map((o) => (
                <button className="patient" key={o.id} disabled={busy} onClick={() => select(o)}>
                  {o.name}
                  <span aria-hidden="true">→</span>
                </button>
              ))}
              {client.user.role === 'manager' && (
                <form
                  className="entry stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const name = String(new FormData(e.currentTarget).get('name'))
                    void perform(() => create(name))
                  }}
                >
                  <Field label="Nome da nova instituição">
                    <input required maxLength={120} name="name" />
                  </Field>
                  <Button type="submit" variant="secondary" busy={busy}>
                    Criar instituição
                  </Button>
                </form>
              )}
            </>
          )}
        </section>
        <section className="panel stack">
          <h2>Recebeu um convite?</h2>
          <Field label="Código pessoal">
            <input
              value={code}
              disabled={busy}
              autoComplete="off"
              onChange={(e) => {
                setScope(undefined)
                setSuccess('')
                setCode(e.target.value.trim())
              }}
            />
          </Field>
          {!scope ? (
            <Button
              disabled={code.length !== 43 || !!(tutor && !child)}
              busy={busy}
              onClick={() => perform(review)}
            >
              Revisar convite
            </Button>
          ) : (
            <>
              <h3>{scope.name}</h3>
              {tutor ? (
                <p>
                  Autorizar a matrícula de <strong>{child?.name}</strong> em {scope.groupName}? A participação
                  no Kids poderá integrar relatórios coletivos durante a matrícula. A instituição não recebe
                  notas clínicas. Você pode encerrar a matrícula nesta tela.
                </p>
              ) : (
                <p>
                  Entrar na equipe como {scope.role === 'pro' ? 'profissional' : 'gestor'}? Seu nome e função
                  ficam visíveis para a equipe.
                </p>
              )}
              <Button disabled={tutor && !child} busy={busy} onClick={() => perform(accept)}>
                {tutor ? 'Autorizar matrícula' : 'Entrar na equipe'}
              </Button>
            </>
          )}
        </section>
      </div>
    </>
  )
}

function Enrollments({ client, child }: { client: Client; child: z.infer<typeof person> }) {
  const [rows, setRows] = useState<z.infer<typeof enrollment>[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, refresh] = useState(0)
  useEffect(() => {
    let active = true
    setError('')
    setRows(undefined)
    pages(client, '/children/' + child.id + '/enrollments', enrollment)
      .then((list) => {
        if (active) setRows(list)
      })
      .catch((e) => {
        if (active) setError(message(e))
      })
    return () => {
      active = false
    }
  }, [client, child.id, reload])
  async function revoke(row: z.infer<typeof enrollment>) {
    if (!confirm('Encerrar a matrícula de ' + child.name + ' em ' + row.name + '?')) return
    setBusy(true)
    try {
      z.object({ revoked: z.literal(true) }).parse(
        await client.request('/organizations/' + row.id + '/enrollments/' + child.id, 'DELETE'),
      )
      refresh((n) => n + 1)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  if (error)
    return (
      <Notice state="error" onRetry={() => refresh((n) => n + 1)}>
        {error}
      </Notice>
    )
  if (!rows) return <Notice state="loading" />
  if (!rows.length) return <Notice state="empty">Nenhuma matrícula ativa autorizada por você.</Notice>
  return (
    <>
      {rows.map((row) => (
        <div className="entry stack" key={row.id}>
          <strong>
            {row.name} · {row.groupName}
          </strong>
          <Button variant="danger" busy={busy} onClick={() => revoke(row)}>
            Encerrar matrícula
          </Button>
        </div>
      ))}
    </>
  )
}
