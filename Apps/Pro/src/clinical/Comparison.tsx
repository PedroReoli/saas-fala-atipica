import { useState } from 'react'
import { Field } from '../../../shared/web'
import { comparePeriods, observationFor } from './activityLibrary'
import { activityNames } from './careModel'

type Round = { game: string; level: number; playedAt: string; correct: number; wrong: number }

export function Comparison({ items, total }: { items: Round[]; total: number }) {
  const [length, setLength] = useState<7 | 30>(7)
  const [filter, setFilter] = useState('')
  const options = new Map(items.map(row => [
    row.game + '/' + row.level,
    (activityNames.get(row.game) ?? row.game) + ' · nível ' + row.level,
  ]))
  const visible = items.filter(row => !filter || row.game + '/' + row.level === filter)
  const selectedGame = filter ? visible[0]?.game : undefined
  const periods = comparePeriods(visible, total - (items.length - visible.length), new Date(), length)
  return <div className="stack">
    <h3>Comparar períodos</h3>
    <div className="row">
      <Field label="Duração de cada período">
        <select value={length} onChange={e => setLength(e.target.value === '7' ? 7 : 30)}>
          <option value="7">7 dias</option><option value="30">30 dias</option>
        </select>
      </Field>
      <Field label="Atividade da comparação">
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Todos os jogos</option>
          {[...options].map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </Field>
    </div>
    <div className="row" aria-live="polite">
      {periods.map(({ start, last, count, partial, correct, attempts }) =>
        <article className="panel stack" key={+start}>
          <strong>{start.toLocaleDateString('pt-BR')} a {last.toLocaleDateString('pt-BR')}</strong>
          <span>{partial ? 'Amostra parcial · ' : ''}{count} {count === 1 ? 'rodada' : 'rodadas'}</span>
          {filter && attempts > 0 && <span>{correct} de {attempts} na primeira tentativa</span>}
        </article>)}
    </div>
    <small>Até as 100 rodadas mais recentes. O período atual inclui hoje até agora, no horário local.
      Escolha um jogo e nível para ver acertos. Uma amostra parcial pode omitir rodadas.</small>
    <aside className="panel stack" aria-live="polite">
      <strong>Como interpretar</strong>
      <span>Uma primeira tentativa pode ter ajuda. Os acertos descrevem a tarefa e não medem evolução da fala.</span>
      {selectedGame && <span>{observationFor(selectedGame)}</span>}
      <small>Na conversa com a família, diferencie o que aconteceu espontaneamente, após uma pista ou com demonstração. Registre a pausa separadamente de uma resposta incorreta.</small>
    </aside>
  </div>
}
