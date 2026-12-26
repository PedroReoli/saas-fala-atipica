import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Request } from '../model'

const sections = {
  members: 'Participantes',
  new: 'Novas avaliações',
  reviewing: 'Em análise',
  resolved: 'Concluídas',
}
const labels = { active: 'Participando', invited: 'Aguardando aceite', suspended: 'Suspenso', declined: 'Fora do piloto' }
const roles = { pro: 'Profissional', manager: 'Gestão', tutor: 'Responsável' }
const categories = {
  navigation: 'Navegação', content: 'Conteúdo', performance: 'Desempenho',
  accessibility: 'Acessibilidade', other: 'Outro assunto',
}
const id = z.int().positive()
const page = z.strictObject({
  more: z.boolean(),
  members: z.array(z.strictObject({
    id, email: z.string(), role: z.enum(['pro','manager','tutor']), state: z.enum(['active','invited','suspended','declined']),
    total: z.int().nonnegative(), revision: id, updated: z.iso.datetime(),
  })),
  items: z.array(z.strictObject({
    id, category: z.enum(['navigation','content','performance','accessibility','other']),
    rating: id.max(5), created: z.iso.datetime(), status: z.enum(['new','reviewing','resolved']),
  })),
})
type Section = keyof typeof sections
type Data = z.infer<typeof page>
const date = (value: string) => new Date(value).toLocaleString('pt-BR')

export default function Beta({ request }: { request: Request }) {
  const [section, setSection] = useState<Section>('members')
  const [pages, setPages] = useState<number[]>([])
  const [data, show] = useState<Data>()
  const [error, fail] = useState('')
  const [notice, inform] = useState('')
  const [busy, wait] = useState(false)
  const [version, refresh] = useState(0)
  const before = pages.at(-1)
  const last = data?.members.at(-1)?.id ?? data?.items.at(-1)?.id
  useEffect(() => {
    let active = true
    request('beta?section=' + section + (before ? '&before=' + before : ''), page)
      .then(result => { if (active) show(result) })
      .catch(e => { if (active) fail(e.message) })
    return () => { active = false }
  }, [request, section, before, version])

  function load(tab: Section, history: number[] = [], message = '') {
    show(undefined)
    fail('')
    inform(message)
    setPages(history)
    setSection(tab)
    refresh(v => v + 1)
  }
  async function save(body: object, question: string, success: string) {
    if (!data || busy || !window.confirm(question)) return
    wait(true)
    fail('')
    inform('')
    try {
      await request('beta', z.strictObject({ saved: z.literal(true) }), body)
      load(section, 'email' in body ? [] : pages, success)
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Atualize a lista antes de repetir.')
    } finally {
      wait(false)
    }
  }
  return <section className="control-center">
    <h2>Piloto e avaliações</h2>
    <p>O convite aparece dentro do aplicativo. Participar ou suspender o piloto não altera licenças, vínculos nem o acesso normal à conta.</p>
    <div className="actions">
      {(Object.keys(sections) as Section[]).map(key =>
        <button key={key} disabled={busy} className={key === section ? '' : 'light'}
          aria-pressed={key === section} onClick={() => load(key)}>{sections[key]}</button>)}
      <button disabled={busy} className="light" onClick={() => load(section, pages)}>Atualizar lista</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error} Confira a conta adulta e atualize a lista.</p>}
    {!data ? !error && <p role="status">Buscando registros…</p> :
      <div className="card">
        {section === 'members' ? <>
          <form onSubmit={e => {
            e.preventDefault()
            const email = String(new FormData(e.currentTarget).get('email')).trim()
            void save({ action: 'invite', email }, 'Convidar ' + email + ' para o piloto?', 'Convite disponível no aplicativo.')
          }}>
            <label>E-mail da conta adulta existente
              <input type="email" required name="email" autoComplete="off" maxLength={254} />
            </label>
            <button disabled={busy}>Convidar para o piloto</button>
          </form>
          {data.members.map(m => {
            const suspend = m.state === 'active' || m.state === 'invited'
            const action = suspend ? 'suspend' : 'reinvite'
            const label = suspend ? 'Suspender participação' : 'Convidar novamente'
            return <article key={m.id} className="policy-line">
              <h3>{m.email}</h3>
              <p>{roles[m.role]} · {labels[m.state]} · Avaliações enviadas · {m.total}</p>
              <p>Última alteração em {date(m.updated)}</p>
              <button className="light" disabled={busy} onClick={() => void save(
                { action, id: m.id, revision: m.revision }, label + ' de ' + m.email + '?',
                suspend ? 'Participação suspensa.' : 'Novo convite disponível. Aguarde o aceite.',
              )}>{label}</button>
            </article>
          })}
        </> : <>
          <p>Avaliações por assunto, sem exibir o autor. A situação de cada avaliação fica visível para quem a enviou.</p>
          {data.items.map(row => {
            const review = row.status === 'new'
            return <article key={row.id} className="policy-line">
              <h3>#{row.id} · {categories[row.category]}</h3>
              <p>Nota {row.rating} de 5 · {date(row.created)}</p>
              {row.status !== 'resolved' && <button disabled={busy} onClick={() => void save(
                { id: row.id, action: review ? 'review' : 'resolve' },
                (review ? 'Iniciar análise de #' : 'Concluir análise de #') + row.id + '?',
                review ? 'Avaliação em análise.' : 'Análise concluída.',
              )}>{review ? 'Analisar avaliação' : 'Concluir análise'}</button>}
            </article>
          })}
        </>}
        {!last && <p>Nenhum registro nesta página.</p>}
        <div className="actions">
          {before && <button className="light" disabled={busy} onClick={() => load(section, pages.slice(0,-1))}>Anterior</button>}
          {data.more && last && <button disabled={busy} onClick={() => load(section, [...pages, last])}>Próxima</button>}
        </div>
      </div>}
  </section>
}
