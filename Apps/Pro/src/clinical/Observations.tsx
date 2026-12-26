import { SkillMonths } from './SkillMonths'
import { useState, useRef } from 'react'
import { z } from 'zod'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Client } from './client'
import type { Goal } from './careModel'

const range = { short: 'Curto', medium: 'Médio', long: 'Longo' }
const row = z.strictObject({
  id: z.uuid(),
  skill: z.string(),
  goalVersion: z.int(),
  slot: z.int(),
  occurrences: z.int(),
  opportunities: z.int(),
  observedAt: z.iso.datetime(),
  horizon: z.enum(['short', 'medium', 'long']),
})
type Item = z.infer<typeof row>
const percent = (item: Item) => Math.round((100 * item.occurrences) / item.opportunities)
export function Observations({ client, childId, goal }: { client: Client; childId: string; goal: Goal }) {
  const path = '/children/' + childId + '/care-plan/observations'
  const [items, show] = useState<Item[]>()
  const [busy, setBusy] = useState(false)
  const [offset, move] = useState(0)
  const [error, fail] = useState('')
  const [notice, notify] = useState('')
  const key = useRef('')
  async function load(skip: number, form?: HTMLFormElement) {
    setBusy(true)
    fail('')
    notify('')
    try {
      if (form) {
        const data = new FormData(form)
        key.current ||= crypto.randomUUID()
        row.parse(
          await client.request(path, 'POST', {
            id: key.current,
            slot: goal.slot,
            goalVersion: goal.version,
            skill: data.get('skill'),
            horizon: data.get('horizon'),
            occurrences: Number(data.get('hits')),
            opportunities: Number(data.get('total')),
          }),
        )
        key.current = ''
        notify('Observação registrada.')
        form.reset()
      }
      const result = z
        .strictObject({ items: z.array(row).max(30) })
        .parse(await client.request(path + '?slot=' + goal.slot + '&offset=' + skip))
      show(result.items)
      move(skip)
    } catch (e) {
      fail(message(e))
      show(undefined)
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="panel">
      <summary>Comparar observações por habilidade</summary>
      <p>
        Registro privado para a versão {goal.version} salva · {goal.goal}. Use a mesma descrição nos registros
        que deseja comparar.
      </p>
      <form
        className="stack"
        onChange={() => {
          key.current = ''
        }}
        onSubmit={(e) => {
          e.preventDefault()
          void load(0, e.currentTarget)
        }}
      >
        <Field label="Habilidade observada">
          <input name="skill" required maxLength={80} disabled={busy} />
        </Field>
        <Field label="Prazo da meta">
          <select name="horizon" disabled={busy}>
            {Object.entries(range).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Oportunidades">
          <input type="number" name="total" min={1} max={1000} required disabled={busy} />
        </Field>
        <Field label="Ocorrências">
          <input type="number" name="hits" min={0} max={1000} required disabled={busy} />
        </Field>
        <Button type="submit" disabled={busy}>
          Registrar observação
        </Button>
      </form>
      {error && <Notice state="error">{error}</Notice>}
      {notice && <Notice state="success">{notice}</Notice>}
      <Button disabled={busy} variant="secondary" onClick={() => load(0)}>
        Consultar observações
      </Button>
      {items?.length === 0 && <p>Sem registros nesta página.</p>}
      {items?.map((item, index) => {
        const previous = items
          .slice(index + 1)
          .find(
            (other) =>
              other.skill === item.skill &&
              other.goalVersion === item.goalVersion &&
              other.horizon === item.horizon,
          )
        return (
          <article className="entry" key={item.id}>
            <strong>
              {item.skill} · {range[item.horizon]} prazo · v{item.goalVersion}
            </strong>
            <p>
              {new Date(item.observedAt).toLocaleString('pt-BR')} · {item.occurrences} de {item.opportunities}{' '}
              ({percent(item)}%)
            </p>
            {previous && (
              <p>
                Registro anterior nesta página · {previous.occurrences} de {previous.opportunities} (
                {percent(previous)}%)
              </p>
            )}
            <SkillMonths client={client} path={path + "/" + item.id} />
          </article>
        )
      })}
      {offset > 0 && (
        <Button disabled={busy} onClick={() => load(offset - 30)}>
          Mais recentes
        </Button>
      )}
      {items?.length === 30 && (
        <Button disabled={busy} onClick={() => load(offset + 30)}>
          Mais antigas
        </Button>
      )}
    </details>
  )
}
