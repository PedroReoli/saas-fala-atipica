import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { ApiError, message, pages, type Client, type Organization } from '../client'

const unit = z.strictObject({
  id: z.string(),
  name: z.string(),
  capacity: z.int(),
  staff: z.int(),
  groups: z.int(),
  revision: z.int(),
})
const item = z.strictObject({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['pro', 'group']),
  unitId: z.string().nullable(),
})
type Directory = { units: z.infer<typeof unit>[]; items: z.infer<typeof item>[] }

export function Units({ client, org }: { client: Client; org: Organization }) {
  const path = '/organizations/' + org.id + '/units'
  const [data, setData] = useState<Directory>()
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState('')
  const [filter, setFilter] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([pages(client, path, unit), pages(client, path + '/directory', item)])
      .then(([units, items]) => {
        if (active) setData({ units, items })
      })
      .catch((e) => {
        if (active) setError(message(e))
      })
    return () => {
      active = false
    }
  }, [client, path, reload])
  function refresh() {
    setEditing('')
    setError('')
    setData(undefined)
    setReload((n) => n + 1)
  }
  async function save(suffix: string, body: unknown) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const result = await client.request(path + suffix, 'POST', body)
      if (suffix) item.omit({ name: true }).parse(result)
      else unit.parse(result)
      setNotice(suffix ? 'Distribuição atualizada.' : 'Unidade salva.')
      refresh()
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 409
          ? 'Confira o nome, a disponibilidade de vagas e se houve alterações. Atualize a lista antes de repetir.'
          : message(e),
      )
      if (e instanceof ApiError && [403, 404].includes(e.status)) setData(undefined)
    } finally {
      setBusy(false)
    }
  }
  const selected = data?.units.find((row) => row.id === editing)
  const filtered = data?.items.filter((row) =>
    row.name.toLocaleLowerCase('pt-BR').includes(filter.trim().toLocaleLowerCase('pt-BR')),
  )
  return (
    <div className="stack">
      <div className="row between">
        <h2>Unidades e vagas</h2>
        <Button
          disabled={busy}
          variant="secondary"
          onClick={() => {
            setNotice('')
            refresh()
          }}
        >
          Atualizar lista
        </Button>
      </div>
      {error && <Notice state="error">{error}</Notice>}
      {notice && <Notice state="info">{notice}</Notice>}
      {!data ? (
        !error && <Notice state="loading" />
      ) : (
        <>
          <details className="panel">
            <summary>Organograma por unidade</summary>
            <h3>{org.name}</h3>
            <ul>
              {[...data.units, { id: null, name: 'Sem unidade' }].map((unit) => (
                <li key={unit.id ?? 'unassigned'}>
                  <strong>{unit.name}</strong>
                  <ul>
                    {data.items
                      .filter((row) => row.unitId === unit.id)
                      .map((row) => (
                        <li key={row.kind + row.id}>
                          {row.kind === 'pro' ? 'Profissional' : 'Grupo ou turma'} · {row.name}
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ul>
          </details>
          <div className="columns">
            <section className="stack">
              <form
                className="panel stack"
                key={editing}
                onSubmit={(event) => {
                  event.preventDefault()
                  const form = new FormData(event.currentTarget)
                  void save('', {
                    name: form.get('name'),
                    capacity: Number(form.get('capacity')),
                    ...(selected && { edit: { id: selected.id, revision: selected.revision } }),
                  })
                }}
              >
                <h3>{selected ? 'Editar unidade' : 'Nova unidade'}</h3>
                <Field label="Nome da unidade">
                  <input required name="name" maxLength={120} defaultValue={selected?.name} disabled={busy} />
                </Field>
                <Field
                  label="Vagas para profissionais"
                  hint="Cada profissional ocupa uma vaga. Grupos e turmas não consomem vagas."
                >
                  <input
                    required
                    type="number"
                    min={Math.max(selected?.staff ?? 0, 1)}
                    max={10000}
                    name="capacity"
                    defaultValue={selected?.capacity}
                    disabled={busy}
                  />
                </Field>
                <Button type="submit" busy={busy}>
                  {selected ? 'Salvar alterações' : 'Cadastrar unidade'}
                </Button>
                {selected && (
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => setEditing('')}>
                    Cancelar edição
                  </Button>
                )}
              </form>
              {data.units.map((row) => (
                <article key={row.id} className="panel stack">
                  <h3>{row.name}</h3>
                  <progress value={row.staff} max={row.capacity} aria-label={'Ocupação de ' + row.name} />
                  <p>
                    {row.staff} de {row.capacity} vagas ocupadas · Grupos e turmas · {row.groups}
                  </p>
                  <Button disabled={busy} variant="secondary" onClick={() => setEditing(row.id)}>
                    Editar {row.name}
                  </Button>
                </article>
              ))}
            </section>
            <section className="panel stack">
              <h3>Distribuir equipe e grupos</h3>
              <p>A distribuição é opcional e não altera permissões de acesso.</p>
              {!data.units.length ? (
                <Notice state="info">Cadastre uma unidade para começar.</Notice>
              ) : (
                <>
                  <Field label="Buscar profissional ou grupo">
                    <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} />
                  </Field>
                  {!filtered?.length && (
                    <Notice state="info">Nenhum profissional ou grupo encontrado.</Notice>
                  )}
                  {filtered?.map((row) => (
                    <Field
                      key={row.kind + row.id}
                      label={(row.kind === 'pro' ? 'Profissional' : 'Grupo ou turma') + ' · ' + row.name}
                    >
                      <select
                        disabled={busy}
                        value={row.unitId ?? ''}
                        onChange={(e) =>
                          void save('/directory', {
                            kind: row.kind,
                            id: row.id,
                            unitId: e.target.value || null,
                            previous: row.unitId,
                          })
                        }
                      >
                        <option value="">Sem unidade</option>
                        {data.units.map((u) => {
                          const full = row.kind === 'pro' && u.staff >= u.capacity && u.id !== row.unitId
                          return (
                            <option key={u.id} value={u.id} disabled={full}>
                              {u.name}
                              {full ? ' · Sem vagas' : ''}
                            </option>
                          )
                        })}
                      </select>
                    </Field>
                  ))}
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
