import { useState, useEffect } from 'react'
import { z } from 'zod'
import { members } from '../management/ManagementModel'
import { Button, Field, Notice } from '../../../shared/web'
import { message, ApiError, pages, person, type Organization, type Client } from '../client'
const themes = { blue: '#054776', green: '#126052', violet: '#603786' }
const resource = person.extend({
  kind: z.enum(['room', 'equipment']),
  unitId: z.string().nullable(),
  capacity: z.int().positive(),
  count: z.int(),
  minutes: z.int(),
  seatMinutes: z.int(),
})
const report = z.strictObject({
  permission: z
    .strictObject({
      scope: z.enum(['default', 'read', 'org', 'unit']),
      revision: z.int().nonnegative(),
      unitId: z.string().nullable(),
    })
    .nullable(),
  config: z.strictObject({
    brand: z.string(),
    theme: z.enum(['blue', 'green', 'violet']),
    managers: z.boolean(),
    version: z.int(),
  }),
  items: z.array(resource).max(50),
  more: z.boolean(),
})
const slots = z.strictObject({
  items: z
    .array(
      z.strictObject({ id: z.string(), start: z.int(), end: z.int(), seats: z.int(), day: z.iso.date() }),
    )
    .max(96),
})
const hour = (n: number) => String(n).padStart(2, '0')
const clock = (n: number) => hour(Math.floor(n / 60)) + ':' + hour(n % 60)
function minutes(input: FormDataEntryValue | null) {
  const [h, m] = String(input).split(':').map(Number)
  return h * 60 + m
}
function today() {
  const d = new Date()
  return d.getFullYear() + '-' + hour(d.getMonth() + 1) + '-' + hour(d.getDate())
}
type Props = { client: Client; org: Organization }
type Snapshot = {
  managers: z.infer<typeof person>[]
  report: z.infer<typeof report>
  units: z.infer<typeof person>[]
  bookings: z.infer<typeof slots>['items']
}
export function Facilities({ client, org }: Props) {
  const prefix = '/organizations/' + org.id
  const path = prefix + '/facilities'
  const [day, date] = useState(today)
  const [offset, move] = useState(0)
  const [manager, choose] = useState('')
  const [active, select] = useState('')
  const [data, set] = useState<Snapshot>()
  const [busy, working] = useState(false)
  const [error, fail] = useState('')
  const [notice, say] = useState('')
  const [generation, refresh] = useState(0)
  useEffect(() => {
    let current = true
    if (!day) return
    Promise.all([
      client.request(
        path +
          '?day=' +
          day +
          '&offset=' +
          offset +
          (manager ? '&managerId=' + encodeURIComponent(manager) : ''),
      ),
      pages(client, prefix + '/units', person),
      org.role === 'owner' ? members(client, org) : Promise.resolve([]),
      active ? client.request(path + '/' + active + '/bookings?day=' + day) : Promise.resolve({ items: [] }),
    ])
      .then(([result, units, team, bookings]) => {
        if (current)
          set({
            managers: team.filter((m) => m.role === 'manager'),
            report: report.parse(result),
            units,
            bookings: slots.parse(bookings).items,
          })
      })
      .catch((e) => {
        if (current) fail(message(e))
      })
    return () => {
      current = false
    }
  }, [active, client, path, prefix, day, offset, generation, org, manager])
  function reload(status = '') {
    set(undefined)
    fail('')
    say(status)
    refresh((v) => v + 1)
  }
  async function save(body: unknown) {
    if (busy) return
    working(true)
    try {
      const result = await client.request(path, 'POST', body)
      z.strictObject({ id: z.string() }).parse(result)
      reload('Alteração confirmada.')
    } catch (e) {
      reload()
      fail(
        e instanceof ApiError && e.status === 409
          ? 'Confira a capacidade, horário disponível e nome do recurso. A duração mínima é de 15 minutos.'
          : message(e),
      )
    } finally {
      working(false)
    }
  }
  const config = data?.report.config
  const owner = org.role === 'owner'
  const selected = data?.report.items.find((r) => r.id === active)
  const permission = data?.report.permission
  const writable =
    owner ||
    permission?.scope === 'org' ||
    (permission?.scope === 'default' && config?.managers) ||
    (permission?.scope === 'unit' && selected?.unitId === permission.unitId)
  return (
    <div className="stack">
      <section className="panel stack" style={{ borderTop: '6px solid ' + themes[config?.theme ?? 'blue'] }}>
        <h2 style={{ color: themes[config?.theme ?? 'blue'] }}>
          {config?.brand ?? org.name} · Salas e equipamentos
        </h2>
        <p>
          Agenda compartilhada da gestão no horário local da unidade. Não inclua nomes de pacientes no
          cadastro.
        </p>
        <Field label="Dia da agenda">
          <input
            type="date"
            value={day}
            disabled={busy}
            onChange={(e) => {
              date(e.target.value)
              reload()
            }}
          />
        </Field>
        {manager && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              choose('')
              reload()
            }}
          >
            Limpar seleção de colaborador
          </Button>
        )}
        <Button variant="secondary" disabled={busy} onClick={() => reload()}>
          Atualizar agenda
        </Button>
      </section>
      {error && <Notice state="error">{error}</Notice>}
      {notice && <Notice state="success">{notice}</Notice>}
      {!day ? (
        <Notice state="info">Selecione um dia.</Notice>
      ) : !config || !data ? (
        !error && <Notice state="loading" />
      ) : (
        <>
          <div className="columns">
            <section className="stack">
              <h3>Ocupação diária</h3>
              {!data.report.items.length && (
                <Notice state="info">Nenhum recurso cadastrado nesta página.</Notice>
              )}
              {data.report.items.map((r) => (
                <article key={r.id} className="panel stack">
                  <h3>{r.name}</h3>
                  <p>
                    {r.kind === 'room' ? 'Sala' : 'Equipamento'} ·{' '}
                    {data.units.find((u) => u.id === r.unitId)?.name ?? 'Geral'} · Capacidade {r.capacity}
                  </p>
                  <p>
                    {r.count} reserva(s) · {r.minutes} min
                  </p>
                  {!!r.minutes && (
                    <>
                      <progress
                        aria-label={'Uso da capacidade de ' + r.name}
                        max={r.minutes * r.capacity}
                        value={r.seatMinutes}
                      />
                      <span>
                        {Math.round((100 * r.seatMinutes) / (r.minutes * r.capacity))}% da capacidade nos
                        horários reservados
                      </span>
                    </>
                  )}
                  <Button
                    disabled={busy}
                    variant={r.id === active ? 'primary' : 'secondary'}
                    onClick={() => {
                      select(r.id)
                      reload()
                    }}
                  >
                    Ver agenda de {r.name}
                  </Button>
                </article>
              ))}
              <div className="row">
                {offset > 0 && (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      move(offset - 50)
                      select('')
                      reload()
                    }}
                  >
                    Anterior
                  </Button>
                )}
                {data.report.more && (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      move(offset + 50)
                      select('')
                      reload()
                    }}
                  >
                    Próxima
                  </Button>
                )}
                <Button variant="secondary" onClick={() => window.print()}>
                  Imprimir esta página
                </Button>
              </div>
            </section>
            <section className="stack">
              {selected && (
                <article className="panel stack">
                  <h3>Agenda · {selected.name}</h3>
                  {!data.bookings.length && <p>Nenhum horário reservado.</p>}
                  {data.bookings.map((row) => (
                    <div key={row.id} className="row between">
                      <span>
                        {clock(row.start)} – {clock(row.end)} · {row.seats} de {selected.capacity}
                      </span>
                      {writable && (
                        <Button
                          disabled={busy}
                          variant="secondary"
                          onClick={() => {
                            if (window.confirm('Cancelar esta reserva?'))
                              void save({ action: 'cancel', bookingId: row.id })
                          }}
                        >
                          Cancelar {clock(row.start)}
                        </Button>
                      )}
                    </div>
                  ))}
                  {writable && (
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault()
                        const form = new FormData(e.currentTarget)
                        void save({
                          action: 'reserve',
                          resourceId: selected.id,
                          day,
                          start: minutes(form.get('start')),
                          end: minutes(form.get('end')),
                          seats: Number(form.get('seats')),
                        })
                      }}
                    >
                      <Field label="Início">
                        <input type="time" name="start" required />
                      </Field>
                      <Field label="Fim no mesmo dia">
                        <input type="time" name="end" required />
                      </Field>
                      <Field label="Vagas a usar">
                        <input
                          name="seats"
                          type="number"
                          min={1}
                          max={selected.capacity}
                          defaultValue={1}
                          required
                        />
                      </Field>
                      <Button type="submit" busy={busy}>
                        Reservar horário
                      </Button>
                    </form>
                  )}
                </article>
              )}
              {!writable && (
                <Notice state="info">A titularidade pode liberar reservas para a coordenação.</Notice>
              )}
              {owner && (
                <>
                  <form
                    className="panel stack"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const form = new FormData(e.currentTarget)
                      void save({
                        action: 'create',
                        name: form.get('name'),
                        kind: form.get('kind'),
                        capacity: Number(form.get('capacity')),
                        unitId: form.get('unit') || null,
                      })
                    }}
                  >
                    <h3>Novo recurso</h3>
                    <Field label="Nome do recurso">
                      <input name="name" required maxLength={80} />
                    </Field>
                    <Field label="Tipo de recurso">
                      <select name="kind">
                        <option value="room">Sala</option>
                        <option value="equipment">Equipamento</option>
                      </select>
                    </Field>
                    <Field label="Capacidade">
                      <input type="number" min={1} max={10000} name="capacity" required />
                    </Field>
                    <Field label="Unidade do recurso">
                      <select name="unit">
                        <option value="">Geral</option>
                        {data.units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Button type="submit" busy={busy}>
                      Cadastrar recurso
                    </Button>
                  </form>
                  <form
                    className="panel stack"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const form = new FormData(e.currentTarget)
                      void save({
                        action: 'settings',
                        brand: form.get('brand'),
                        theme: form.get('theme'),
                        managers: form.get('access') === 'yes',
                        version: config.version,
                      })
                    }}
                  >
                    <h3>Identidade da agenda e acesso</h3>
                    <Field label="Marca da agenda">
                      <input name="brand" maxLength={80} defaultValue={config.brand.slice(0, 80)} required />
                    </Field>
                    <Field label="Cor da agenda">
                      <select name="theme" defaultValue={config.theme}>
                        <option value="blue">Azul</option>
                        <option value="green">Verde</option>
                        <option value="violet">Violeta</option>
                      </select>
                    </Field>
                    <Field label="Padrão para a coordenação">
                      <select name="access" defaultValue={config.managers ? 'yes' : 'no'}>
                        <option value="no">Somente consulta</option>
                        <option value="yes">Reservar e cancelar</option>
                      </select>
                    </Field>
                    <Button type="submit" busy={busy}>
                      Salvar preferências da agenda
                    </Button>
                  </form>
                  <section className="panel stack">
                    <h3>Acesso individual</h3>
                    <p>
                      A regra individual substitui o padrão da coordenação. Todos os coordenadores continuam
                      podendo consultar a agenda.
                    </p>
                    <Field label="Colaborador da coordenação">
                      <select
                        value={manager}
                        disabled={busy}
                        onChange={(e) => {
                          choose(e.target.value)
                          reload()
                        }}
                      >
                        <option value="">Selecione uma conta</option>
                        {data.managers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} · {m.id}
                          </option>
                        ))}
                      </select>
                    </Field>
                    {manager && permission && (
                      <form
                        className="stack"
                        onSubmit={(e) => {
                          e.preventDefault()
                          const rule = String(new FormData(e.currentTarget).get('rule'))
                          const specific = rule.startsWith('unit:')
                          void save({
                            action: 'permission',
                            managerId: manager,
                            scope: specific ? 'unit' : rule,
                            unitId: specific ? rule.slice(5) : null,
                            revision: permission.revision,
                          })
                        }}
                      >
                        <Field label="Onde pode reservar e cancelar">
                          <select
                            name="rule"
                            defaultValue={
                              permission.scope === 'unit' ? 'unit:' + permission.unitId : permission.scope
                            }
                          >
                            <option value="default">Seguir padrão atual e futuro</option>
                            <option value="read">Somente consulta</option>
                            <option value="org">Toda a instituição</option>
                            {data.units.map((u) => (
                              <option key={u.id} value={'unit:' + u.id}>
                                Somente {u.name}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Button type="submit" busy={busy}>
                          Aplicar acesso individual
                        </Button>
                      </form>
                    )}
                  </section>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
