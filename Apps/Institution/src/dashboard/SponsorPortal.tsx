import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Notice } from '../../../shared/web'
import { message, type Client } from '../client'

const topics = { accessibility: 'Jogos acessíveis', training: 'Formação de equipes', pilot: 'Piloto institucional' }
const bulletin = z.strictObject({
  id: z.uuid(), project: z.enum(['accessibility', 'training', 'pilot']), period: z.string().regex(/^20\d{2}-T[1-4]$/),
  materials: z.int().nonnegative(), workshops: z.int().nonnegative(),
})
const response = z.strictObject({ items: z.array(bulletin).max(11) })

export function SponsorPortal({ client }: { client: Client }) {
  const [offset, select] = useState<number>()
  const [rows, show] = useState<z.infer<typeof response>['items']>()
  const [error, warn] = useState('')
  const [revision, refresh] = useState(0)
  useEffect(() => {
    if (offset === undefined) return
    let current = true
    show(undefined)
    warn('')
    client.request('/sponsorships?limit=11&offset=' + offset)
      .then(result => { if (current) show(response.parse(result).items) })
      .catch(e => { if (current) warn(message(e)) })
    return () => { current = false }
  }, [client, offset, revision])
  if (offset === undefined)
    return <div><Button variant="secondary" onClick={() => select(0)}>Portal do patrocinador</Button></div>
  return <section className="panel stack" aria-label="Portal do patrocinador">
    <div className="row between">
      <h2>Projetos apoiados</h2>
      <Button variant="secondary" onClick={() => { show(undefined); select(undefined) }}>Fechar portal</Button>
    </div>
    <p>Entregas trimestrais informadas pela equipe do FalaAtípica para sua conta. Os números descrevem ações do projeto, sem medir resultados clínicos.</p>
    {error ? <Notice state="error">{error}</Notice> : !rows ? <p role="status">Buscando boletins…</p> :
      !rows.length ? <p>Nenhum boletim publicado para esta conta nesta página.</p> :
      rows.slice(0, 10).map(row => <article key={row.id} className="panel stack">
        <span className="eyebrow">{row.period}</span>
        <h3>{topics[row.project]}</h3>
        <div className="row"><b>Materiais entregues · {row.materials}</b><b>Oficinas realizadas · {row.workshops}</b></div>
      </article>)}
    <div className="row">
      {offset > 0 && <Button variant="secondary" onClick={() => select(offset - 10)}>Voltar página</Button>}
      <Button variant="secondary" onClick={() => refresh(v => v + 1)}>Atualizar boletins</Button>
      {rows && rows.length > 10 && <Button onClick={() => select(offset + 10)}>Mais boletins</Button>}
    </div>
  </section>
}
