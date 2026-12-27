import { useState } from 'react'
import { Button, Field, Notice } from '../../../shared/web'
import { ideas } from './activityLibrary'
import { appendInvitation, handouts, invitation, supports } from './homePracticeModel'
import './print.css'

export function ActivitySheets({ game, disabled }: { game: string; disabled: boolean }) {
  const [error, fail] = useState(false)
  function print(selected?: string) {
    fail(false)
    const cards = handouts(selected)
    if (!cards.length || document.querySelector('.fa-report-print')) return fail(true)
    const sheet = document.createElement('section')
    sheet.className = 'fa-report-print'
    try {
      for (const card of cards) {
        const article = document.createElement('article')
        article.className = 'fa-home-card'
        for (const [tag, text] of [
          ['small', 'FalaAtípica · Brincar em casa'], ['h2', card.goal], ['p', card.guidance],
          ['p', card.closing], ['strong', 'Para conversar depois'], ['p', card.reflection],
        ]) {
          const line = document.createElement(tag)
          line.textContent = text
          article.append(line)
        }
        sheet.append(article)
      }
      document.body.append(sheet)
      window.print()
    } catch {
      fail(true)
    } finally {
      sheet.remove()
    }
  }
  return <div className="stack">
    <small>A impressão inclui só propostas do catálogo, sem dados da criança ou alterações do plano.
      Desative cabeçalhos e rodapés do navegador para evitar a inclusão do endereço da página.</small>
    <div className="row">
      {game && <Button type="button" disabled={disabled} variant="secondary" onClick={() => print(game)}>
        Imprimir esta atividade
      </Button>}
      <Button type="button" disabled={disabled} variant="secondary" onClick={() => print()}>
        Imprimir biblioteca ou salvar PDF
      </Button>
    </div>
    {error && <Notice state="error">Não foi possível abrir a impressão. Confira o navegador e tente novamente.</Notice>}
  </div>
}

type Props = { guidance: string; append: (text: string) => void; disabled: boolean }
export function FamilyInvitation({ guidance, append, disabled }: Props) {
  const [game, choose] = useState('')
  const [support, select] = useState('')
  const proposal = invitation(game, support)
  const next = appendInvitation(guidance, proposal)
  return <details className="practice-card">
    <summary>Adaptar uma atividade para a família</summary>
    <div className="stack">
      <p>Combine uma proposta com o apoio que faz sentido para esta família. Revise o exemplo antes de salvar.</p>
      <Field label="Atividade da devolutiva">
        <select value={game} disabled={disabled} onChange={event => choose(event.target.value)}>
          <option value="">Escolha uma atividade</option>
          {ideas.map(item => <option key={item.game} value={item.game}>{item.goal}</option>)}
        </select>
      </Field>
      <Field label="Forma de participação">
        <select value={support} disabled={disabled} onChange={event => select(event.target.value)}>
          <option value="">Escolha um exemplo</option>
          {supports.map(item => <option key={item.name}>{item.name}</option>)}
        </select>
      </Field>
      {proposal && <>
        <p aria-live="polite" style={{ whiteSpace: 'pre-wrap' }}>{proposal}</p>
        {next === null && <small>{guidance.includes(proposal) ? 'Esta ideia já está na orientação.' :
          'A ideia ultrapassa o espaço disponível. Encurte a orientação antes de incluir.'}</small>}
        <Button type="button" variant="secondary" disabled={disabled || !next}
          onClick={() => { if (next) append(next) }}>Acrescentar à orientação editável</Button>
      </>}
    </div>
  </details>
}
