import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Client, type Organization } from '../client'

const stats = z.strictObject({
  managers: z.int(),
  professionals: z.int(),
  groups: z.int(),
  classes: z.int(),
  invitations: z.int(),
  plan: z.enum(['basic', 'plus', 'enterprise']).nullable(),
  status: z.enum(['active', 'expired', 'suspended', 'none']),
  expiresAt: z.iso.datetime().nullable(),
})
const labels = { active: 'Ativa', expired: 'Vencida', suspended: 'Suspensa', none: 'Sem licença' }
export function Overview({ client, org }: { client: Client; org: Organization }) {
  const path = '/organizations/' + org.id
  const [data, setData] = useState<z.infer<typeof stats>>()
  const [text, write] = useState('')
  const [kind, choose] = useState('class')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [notice, show] = useState('')
  const [reload, refresh] = useState(0)
  useEffect(() => {
    let current = true
    client
      .request(path + '/overview')
      .then((value) => {
        if (current) setData(stats.parse(value))
      })
      .catch((e) => {
        if (current) fail(message(e))
      })
    return () => {
      current = false
    }
  }, [client, path, reload])
  const names = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const valid =
    names.length > 0 &&
    names.length <= 25 &&
    names.every((name) => name.length <= 120) &&
    new Set(names.map((name) => name.toLocaleLowerCase('pt-BR'))).size === names.length
  async function submit() {
    if (!valid || busy) return
    wait(true)
    fail('')
    show('')
    try {
      const result = await client.request(path + '/groups/import', 'POST', {
        items: names.map((name) => ({ name, kind })),
      })
      z.object({ created: z.literal(names.length) }).parse(result)
      show('Cadastros concluídos · ' + names.length)
      write('')
      setData(undefined)
      refresh((n) => n + 1)
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <section className="panel stack">
      <h2>Estrutura e licença</h2>
      {data ? (
        <>
          <p>
            Gestão · {data.managers} pessoas
            <br />
            Profissionais · {data.professionals}
            <br />
            Convites de equipe em aberto · {data.invitations}
          </p>
          <p>
            Turmas · {data.classes} &nbsp; Grupos · {data.groups}
          </p>
          <strong>
            {labels[data.status]} {data.plan && '· ' + data.plan}{' '}
            {data.expiresAt && '· vencimento em ' + new Date(data.expiresAt).toLocaleDateString('pt-BR')}
          </strong>
        </>
      ) : (
        !error && <Notice state="loading" />
      )}
      <details>
        <summary>Cadastrar várias turmas ou grupos</summary>
        <div className="stack">
          <Field label="Categoria do lote">
            <select disabled={busy} value={kind} onChange={(e) => choose(e.target.value)}>
              <option value="class">Turmas</option>
              <option value="group">Grupos</option>
            </select>
          </Field>
          <Field
            label="Um nome por linha"
            hint="Até 25 nomes distintos, com até 120 caracteres cada. Não inclua dados pessoais. Se um nome já existir, todo o lote será cancelado."
          >
            <textarea
              disabled={busy}
              value={text}
              rows={5}
              maxLength={3200}
              onChange={(e) => {
                write(e.target.value)
                show('')
                fail('')
              }}
            />
          </Field>
          {names.length > 0 && !valid && (
            <Notice state="error">Confira o limite e os nomes repetidos.</Notice>
          )}
          <Button disabled={!valid} busy={busy} onClick={submit}>
            Confirmar lote ({names.length})
          </Button>
        </div>
      </details>
      {error && <Notice state="error">{error}</Notice>}
      {notice && <Notice state="success">{notice}</Notice>}
      <Button
        variant="secondary"
        disabled={busy}
        onClick={() => {
          fail('')
          setData(undefined)
          refresh((n) => n + 1)
        }}
      >
        Atualizar estrutura
      </Button>
    </section>
  )
}
