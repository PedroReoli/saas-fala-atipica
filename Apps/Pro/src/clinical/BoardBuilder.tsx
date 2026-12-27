import { useRef, useState } from 'react'
import { Button, Field, Notice } from '../../../shared/web'
import { appendBoard, label, picture, proposal, symbols, type Card } from './boardModel'

type Props = { disabled: boolean; guidance: string; add: (text: string) => void }

export function BoardBuilder({ disabled, guidance, add }: Props) {
  const [cards, set] = useState<Card[]>([{ symbol: 'bola', phrase: 'Quero brincar' }])
  const [error, fail] = useState(false)
  const preview = useRef<HTMLDivElement>(null)
  const text = proposal(cards)
  const next = appendBoard(guidance, text)
  function edit(index: number, changes: Partial<Card>) {
    fail(false)
    set(cards.map((card, i) => i === index ? { ...card, ...changes } : card))
  }
  function print() {
    const el = preview.current
    if (!el || !text) return
    fail(false)
    if (document.querySelector('.fa-report-print') ||
        [...el.querySelectorAll('img')].some(img => !img.complete || !img.naturalWidth)) return fail(true)
    const sheet = document.createElement('section')
    try {
      sheet.className = 'fa-report-print'
      sheet.append(el.cloneNode(true))
      document.body.append(sheet)
      window.print()
    } catch {
      fail(true)
    } finally {
      sheet.remove()
    }
  }
  return <details className="practice-card">
    <summary>Montar prancha de comunicação</summary>
    <div className="stack" onKeyDown={event => {
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault()
    }}>
      <p>Escolha até seis frases distintas com a família. Evite dados pessoais. A montagem é temporária e não altera o Kids.</p>
      {cards.map(({ symbol, phrase }, i) => <div key={i} className="row">
        <Field label={'Figura ' + (i + 1)}>
          <select disabled={disabled} value={symbol} onChange={e => edit(i, { symbol: e.target.value })}>
            {symbols.map(key => <option key={key} value={key}>{label(key)}</option>)}
          </select>
        </Field>
        <Field label={'Frase ' + (i + 1)}>
          <input maxLength={48} autoComplete="off" disabled={disabled} value={phrase} onChange={e => edit(i, { phrase: e.target.value })} />
        </Field>
        <Button type="button" variant="secondary" disabled={disabled || cards.length === 1}
          onClick={() => set(cards.filter((_, n) => n !== i))}>Remover cartão {i + 1}</Button>
      </div>)}
      <Button type="button" variant="secondary" disabled={disabled || cards.length === 6}
        onClick={() => set([...cards, { symbol: 'livro', phrase: '' }])}>Adicionar cartão</Button>
      <div className="board-preview" ref={preview}>
        {cards.map((card, i) => <div key={i}>
          <img alt={label(card.symbol)} src={picture(card.symbol)} width={96} height={96} />
          <strong>{card.phrase.trim()}</strong>
        </div>)}
      </div>
      {!text && <small role="status">Preencha os cartões com frases diferentes.</small>}
      {text && !next && <small role="status">{guidance.includes(text) ? 'Sugestão já incluída.' : 'A proposta não cabe na orientação de 500 caracteres. Encurte o texto.'}</small>}
      <small>Imprima apenas os cartões ou acrescente as instruções ao rascunho. Confira o destinatário e o estado do plano antes de salvar. Desative cabeçalhos e rodapés da impressora.</small>
      <Button type="button" variant="secondary" disabled={disabled || !text} onClick={print}>Imprimir cartões</Button>
      <Button type="button" variant="secondary" disabled={disabled || !next}
        onClick={() => { if (next) add(next) }}>Acrescentar prancha à orientação</Button>
      {error && <Notice state="error">Confira se as figuras carregaram e tente imprimir novamente.</Notice>}
    </div>
  </details>
}
