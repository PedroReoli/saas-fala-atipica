import { useState } from 'react'
import { Button, Field, Notice } from '../../../shared/web'
import { appendSection, models, selectedTopics, topics, summaryLimit } from './ReportModels'

type GuideProps = {
  owner: string
  summary: string
  append: (summary: string) => void
  pending: string
  setPending: (text: string) => void
  disabled: boolean
}

export function ReportGuide({ owner, summary, append, pending, setPending, disabled }: GuideProps) {
  const [area, setArea] = useState('')
  const [section, setSection] = useState(0)
  const [custom, setCustom] = useState<string>()
  const storageKey = 'fala.report.topics.v1.' + owner
  const [storageIssue, failure] = useState(false)
  const [chosen, setChosen] = useState(() => {
    try { return selectedTopics(localStorage.getItem(storageKey)) }
    catch { return [] }
  })
  function select(next: string[]) {
    setChosen(next)
    setSection(0)
    setCustom(undefined)
    setArea(next.length ? 'Meu modelo' : '')
    try {
      if (next.length) localStorage.setItem(storageKey, JSON.stringify(next))
      else localStorage.removeItem(storageKey)
      failure(false)
    } catch { failure(true) }
  }
  const model = area === 'Meu modelo'
    ? { name: area, sections: chosen.map(title => [title, topics.find(t => t.title === title)?.prompt]) }
    : models.find((item) => item.name === area)
  const topic = model?.sections[section]
  const heading = custom ?? topic?.[0] ?? ''
  const result = appendSection(summary, heading, pending)
  const writing = !!pending.trim()
  return (
    <div className="stack">
      <details>
        <summary>Personalizar meu modelo</summary>
        <p>Marque os tópicos na ordem desejada. Só a seleção fica salva neste navegador para a sua conta.</p>
        <fieldset disabled={disabled || writing} className="stack">
          <legend>Tópicos disponíveis</legend>
          {topics.map(({ title, area }) => <label key={title}>
            <input type="checkbox" checked={chosen.includes(title)} onChange={event =>
              select(event.target.checked ? [...chosen, title] : chosen.filter(t => t !== title))} />
            {' '}{chosen.includes(title) && (chosen.indexOf(title) + 1) + '. '}{area} · {title}
          </label>)}
          <Button type="button" variant="secondary" disabled={!chosen.length} onClick={() => select([])}>
            Apagar meu modelo
          </Button>
        </fieldset>
        {storageIssue && <Notice state="error">A alteração vale só neste editor. O navegador não confirmou a gravação.</Notice>}
      </details>
      <Field
        label="Modelo por área"
        hint="Use os tópicos que fizerem sentido para a família. Você pode editar os títulos e o resumo."
      >
        <select
          value={area}
          disabled={disabled || writing}
          onChange={(event) => {
            setArea(event.target.value)
            setCustom(undefined)
            setSection(0)
          }}
        >
          <option value="">Texto livre</option>
          {!!chosen.length && <option>Meu modelo</option>}
          {models.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </Field>
      {model && topic && (
        <>
          <Field label="Tópico do modelo">
            <select
              value={section}
              disabled={disabled || writing}
              onChange={(event) => {
                setSection(Number(event.target.value))
                setCustom(undefined)
              }}
            >
              {model.sections.map(([label], index) => (
                <option value={index} key={label}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Título no resumo">
            <input
              value={heading}
              maxLength={80}
              disabled={disabled}
              onChange={(e) => setCustom(e.target.value)}
            />
          </Field>
          <Field label="Observação para este tópico" hint={topic[1]}>
            <textarea
              rows={3}
              maxLength={summaryLimit}
              value={pending}
              disabled={disabled}
              onChange={(e) => setPending(e.target.value)}
            />
          </Field>
          {writing && !disabled && (
            <Notice state={result ? 'info' : 'error'}>
              {!heading.trim()
                ? 'Informe o título do tópico.'
                : result
                  ? 'Inclua o tópico no resumo ou limpe a observação para continuar.'
                  : 'O tópico e o resumo juntos ultrapassam 4.000 caracteres. Reduza o texto antes de incluir.'}
            </Notice>
          )}
          <Button
            variant="secondary"
            disabled={!result || disabled}
            onClick={() => {
              if (result) {
                append(result)
                setPending('')
                setCustom(undefined)
                setSection((section + 1) % model.sections.length)
              }
            }}
          >
            Incluir tópico no resumo
          </Button>
        </>
      )}
    </div>
  )
}

export function ReviewedAction({
  sharing,
  label,
  submit,
}: {
  sharing: boolean
  label: string
  submit: () => void
}) {
  const [checked, setChecked] = useState(false)
  return (
    <>
      <label>
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />{' '}
        {sharing
          ? 'Revisei o conteúdo e conferi o destinatário.'
          : 'Revisei o resumo e deixei de fora as anotações privadas.'}
      </label>
      <Button
        disabled={!checked}
        onClick={() => {
          if (checked) submit()
        }}
      >
        {label}
      </Button>
    </>
  )
}
