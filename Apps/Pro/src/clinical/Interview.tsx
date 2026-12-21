import { useState } from 'react'
import { Field } from '../../../shared/web'

const interviews = new Map([
  ['Psicologia', ['Como a criança manifesta que quer uma pausa?', 'Que situações trazem conforto ou incômodo?']],
  ['Fonoaudiologia', ['Que recursos a criança usa para se comunicar?', 'Quando a família percebe que ela foi compreendida?']],
  ['Terapia ocupacional', ['Que atividades da rotina ela prefere?', 'O que facilita a participação nesses momentos?']],
  ['Pedagogia', ['Quais materiais despertam interesse?', 'Que adaptações já funcionaram na sala de aula?']],
  ['Psicopedagogia', ['Como a criança explora uma tarefa nova?', 'Que estratégias ela escolhe ao encontrar dificuldade?']],
])

export function Interview() {
  const [area, setArea] = useState('')
  return <details>
    <summary>Roteiro de anamnese</summary>
    <div className="stack">
      <p>Adapte as perguntas ao encontro. Registre na nota apenas o necessário para o acompanhamento.</p>
      <Field label="Área da entrevista">
        <select value={area} onChange={event => setArea(event.target.value)}>
          <option value="">Questões gerais</option>
          {[...interviews.keys()].map(name => <option key={name}>{name}</option>)}
        </select>
      </Field>
      <ol>
        <li>O que a criança e a família esperam deste acompanhamento?</li>
        <li>De que jeito a criança prefere participar da conversa?</li>
        {interviews.get(area)?.map(prompt => <li key={prompt}>{prompt}</li>)}
        <li>Qual próximo passo foi combinado e quem pode participar?</li>
      </ol>
    </div>
  </details>
}
