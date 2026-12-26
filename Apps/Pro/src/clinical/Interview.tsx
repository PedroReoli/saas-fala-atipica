import { useState } from 'react'
import { Button, Field, Notice } from '../../../shared/web'
import { models } from './ReportModels'
import { appendOutline, outline } from './InterviewModel'

export function Interview({ text, insert }: { text: string; insert: (value: string) => void }) {
  const [area, choose] = useState(0)
  const [progress, mode] = useState(false)
  const [fields, update] = useState(() => outline(models[0].name, false, []))
  const [custom, mark] = useState(false)
  function change(index: number, evolution: boolean) {
    if (custom && !confirm('Trocar as perguntas personalizadas pelas do modelo?')) return
    const model = models[index]
    choose(index)
    mode(evolution)
    mark(false)
    update(outline(model.name, evolution, model.sections.map(([title]) => title)))
  }
  const title = (progress ? 'Evolução' : 'Anamnese') + ' · ' + models[area].name
  const next = appendOutline(text, title, fields)
  return (
    <details className="practice-card">
      <summary>Roteiro de anamnese e evolução</summary>
      <div className="stack">
        <p>Adapte os títulos, insira no rascunho e escreva as respostas na anotação privada.</p>
        <div className="row">
          <Field label="Área da entrevista">
            <select value={area} onChange={event => change(Number(event.target.value), progress)}>
              {models.map((model, i) => <option value={i} key={model.name}>{model.name}</option>)}
            </select>
          </Field>
          <Field label="Modelo da anotação">
            <select value={Number(progress)} onChange={event => change(area, event.target.value === '1')}>
              <option value="0">Anamnese</option>
              <option value="1">Evolução</option>
            </select>
          </Field>
        </div>
        {fields.map((label, i) => (
          <Field label={'Tópico ' + (i + 1)} key={i}>
            <input maxLength={180} value={label} placeholder="Deixe vazio para omitir" onChange={e => {
              mark(true)
              update(fields.map((value, index) => index === i ? e.target.value : value))
            }} />
          </Field>
        ))}
        <div className="row">
          <Button variant="secondary" disabled={fields.length >= 12} onClick={() => {
            mark(true)
            update([...fields, ''])
          }}>Novo tópico</Button>
          <Button disabled={!next} onClick={event => {
            if (next) {
              insert(next)
              const container = event.currentTarget.closest('details')
              if (container) container.open = false
              const editor = container?.parentElement?.querySelector('textarea')
              editor?.focus()
            }
          }}>Inserir no rascunho</Button>
        </div>
        {!next && <Notice state="info">Preencha pelo menos um tópico e respeite o limite de 8.000 caracteres da nota.</Notice>}
      </div>
    </details>
  )
}
