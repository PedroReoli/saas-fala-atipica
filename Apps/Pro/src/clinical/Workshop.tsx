import { useEffect, useState } from 'react'
import { z } from 'zod'
import {
  Sun,
  Moon,
  Flower2,
  TreeDeciduous,
  House,
  Fish,
  Cat,
  Dog,
  Apple,
  Banana,
  Book,
  Car,
} from 'lucide-react'
import { Button, Field, Notice } from '../../../shared/web'
import { message, type Child, type Client } from './client'

const pictures = {
  Sol: Sun,
  Lua: Moon,
  Flor: Flower2,
  Árvore: TreeDeciduous,
  Casa: House,
  Peixe: Fish,
  Gato: Cat,
  Cachorro: Dog,
  Maçã: Apple,
  Banana,
  Livro: Book,
  Carro: Car,
}
type Picture = keyof typeof pictures
const catalog = Object.keys(pictures) as Picture[]
const option = z.enum(catalog)
const task = z.strictObject({
  id: z.uuid(),
  prompt: z.string(),
  skill: z.string(),
  mode: z.enum(['picture', 'word']),
  answer: option,
  options: z.array(option),
  days: z.int(),
  rounds: z.int(),
})
const report = task.extend({
  active: z.boolean(),
  played: z.int(),
  correct: z.int(),
  last: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime(),
})
type Draft = z.infer<typeof task>
function initial(): Draft {
  return {
    id: crypto.randomUUID(),
    prompt: 'Onde está o gato?',
    skill: 'Vocabulário',
    mode: 'picture',
    options: ['Gato', 'Peixe', 'Flor'],
    answer: 'Gato',
    rounds: 3,
    days: 7,
  }
}

export function Workshop({
  client,
  child,
  dirty,
}: {
  client: Client
  child: Child
  dirty: (v: boolean) => void
}) {
  const [form, set] = useState(initial)
  const [rows, list] = useState<z.infer<typeof report>[]>()
  const [busy, lock] = useState(false)
  const [feedback, notify] = useState('')
  const [error, fail] = useState('')
  const [reload, refresh] = useState(0)
  const [offset, page] = useState(0)
  const path = '/children/' + child.id + '/studio'
  useEffect(() => {
    let active = true
    client
      .request(path + '?offset=' + offset)
      .then((raw) => {
        const data = z.strictObject({ items: z.array(report).max(20) }).parse(raw)
        if (active) list(data.items)
      })
      .catch((e) => {
        if (active) fail(message(e))
      })
    return () => {
      active = false
    }
  }, [client, path, reload, offset])
  function update(change: Partial<Draft>) {
    set({ ...form, ...change, id: crypto.randomUUID() })
    dirty(true)
    notify('')
  }
  function load(start: number) {
    page(start)
    list(undefined)
    fail('')
    refresh((r) => r + 1)
  }
  async function save(stop?: string) {
    if (busy) return
    lock(true)
    notify('')
    fail('')
    try {
      const raw = await client.request(path + (stop ? '/' + stop + '/stop' : ''), 'POST', stop ? {} : form)
      z.strictObject({ id: z.literal(stop ?? form.id) }).parse(raw)
      if (!stop) {
        dirty(false)
        set(initial())
      }
      notify(stop ? 'Atividade encerrada.' : 'Atividade enviada ao Kids.')
      load(0)
    } catch (e) {
      fail(message(e))
    } finally {
      lock(false)
    }
  }
  const valid =
    form.options.length >= 2 &&
    form.options.includes(form.answer) &&
    !!form.prompt.trim() &&
    !!form.skill.trim()
  return (
    <div className="stack">
      <section className="panel stack">
        <h2>Oficina de atividades</h2>
        <p>
          Crie uma pergunta para {child.name}. Use apenas instruções de jogo, sem informações clínicas. Até
          cinco propostas ativas por profissional.
        </p>
        <Field label="Habilidade acompanhada">
          <input
            disabled={busy}
            maxLength={60}
            value={form.skill}
            onChange={(e) => update({ skill: e.target.value })}
          />
        </Field>
        <Field label="Tipo de atividade">
          <select
            disabled={busy}
            value={form.mode}
            onChange={(e) => update({ mode: e.target.value === 'word' ? 'word' : 'picture' })}
          >
            <option value="picture">Escolher uma figura</option>
            <option value="word">Ler e escolher a palavra</option>
          </select>
        </Field>
        <Field label="Pergunta para o Kids">
          <input
            disabled={busy}
            maxLength={140}
            value={form.prompt}
            onChange={(e) => update({ prompt: e.target.value })}
          />
        </Field>
        <p>Escolha de duas a cinco alternativas. A dificuldade aumenta com a quantidade.</p>
        <div className="row">
          {catalog.map((key) => {
            const Icon = pictures[key]
            const selected = form.options.includes(key)
            return (
              <Button
                key={key}
                disabled={busy || (!selected && form.options.length === 5)}
                aria-pressed={selected}
                variant={selected ? 'primary' : 'secondary'}
                onClick={() => {
                  const options = selected ? form.options.filter((k) => k !== key) : [...form.options, key]
                  update({
                    options,
                    answer: options.includes(form.answer) ? form.answer : (options[0] ?? key),
                  })
                }}
              >
                <Icon size={24} aria-hidden />
                {key}
              </Button>
            )
          })}
        </div>
        <Field label="Alternativa correta">
          <select
            disabled={busy || !form.options.length}
            value={form.answer}
            onChange={(e) => update({ answer: option.parse(e.target.value) })}
          >
            {form.options.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
        <div className="row">
          <Field label="Rodadas">
            <select
              disabled={busy}
              value={form.rounds}
              onChange={(e) => update({ rounds: Number(e.target.value) })}
            >
              {[1, 2, 3, 5, 10, 20].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Field>
          <Field label="Validade em dias">
            <select
              disabled={busy}
              value={form.days}
              onChange={(e) => update({ days: Number(e.target.value) })}
            >
              {[1, 3, 7, 14, 30, 60, 90].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Field>
        </div>
        <article className="panel stack">
          <span className="eyebrow">Prévia · {form.options.length} alternativas</span>
          <h3>{form.prompt}</h3>
          <div className="row">
            {form.options.map((k) => {
              const Icon = pictures[k]
              return form.mode === 'word' ? (
                <strong key={k}>{k}</strong>
              ) : (
                <Icon key={k} aria-label={k} role="img" size={54} color="#075688" />
              )
            })}
          </div>
        </article>
        <Button disabled={!valid || busy} onClick={() => void save()}>
          Enviar atividade ao Kids
        </Button>
        {feedback && <Notice state="success">{feedback}</Notice>}
        {error && <Notice state="error">{error}</Notice>}
      </section>
      <section className="panel stack">
        <h2>Minhas prescrições</h2>
        <Button variant="secondary" disabled={busy} onClick={() => load(0)}>
          Atualizar resultados
        </Button>
        {!rows && !error && <Notice state="loading" />}
        {rows?.length === 0 && <Notice state="empty">Nenhuma atividade nesta página.</Notice>}
        {rows?.map((row) => (
          <article key={row.id} className="panel stack">
            <strong>{row.prompt}</strong>
            <p>
              {row.skill} · {row.active ? 'Disponível' : 'Encerrada'} · validade até{' '}
              {new Date(row.expiresAt).toLocaleString('pt-BR')}
            </p>
            <p>
              {row.played} de {row.rounds} rodadas · {row.correct} acertos
              {row.last ? ' · Última em ' + new Date(row.last).toLocaleString('pt-BR') : ''}
            </p>
            {row.active && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Encerrar esta atividade?')) void save(row.id)
                }}
              >
                Encerrar atividade
              </Button>
            )}
          </article>
        ))}
        {offset > 0 && (
          <Button variant="secondary" disabled={busy} onClick={() => load(offset - 20)}>
            Página anterior
          </Button>
        )}
        {rows?.length === 20 && (
          <Button variant="secondary" disabled={busy} onClick={() => load(offset + 20)}>
            Mais atividades
          </Button>
        )}
      </section>
    </div>
  )
}
