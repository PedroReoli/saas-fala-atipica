const interviews = new Map([
  ['Psicologia', ['Como a criança manifesta que quer uma pausa?', 'Que situações trazem conforto ou incômodo?']],
  ['Fonoaudiologia', ['Que recursos a criança usa para se comunicar?', 'Quando a família percebe que ela foi compreendida?']],
  ['Terapia ocupacional', ['Que atividades da rotina ela prefere?', 'O que facilita a participação nesses momentos?']],
  ['Pedagogia', ['Quais materiais despertam interesse?', 'Que adaptações já funcionaram na sala de aula?']],
  ['Psicopedagogia', ['Como a criança explora uma tarefa nova?', 'Que estratégias ela escolhe ao encontrar dificuldade?']],
])

export function outline(area: string, progress: boolean, prompts: readonly string[]) {
  if (progress) return [...prompts, 'Mudanças desde o encontro anterior', 'Próxima ação e data de revisão']
  return [
    'O que a criança e a família esperam deste acompanhamento?',
    'De que jeito a criança prefere participar da conversa?',
    ...(interviews.get(area) ?? []),
    'Qual próximo passo foi combinado e quem pode participar?',
  ]
}

export function appendOutline(text: string, title: string, fields: string[]) {
  const labels = fields.map((value) => value.trim()).filter(Boolean)
  if (!labels.length || labels.some(label => label.length > 180)) return null
  const block = [title, ...labels].join('\n\n')
  const next = [text.trimEnd(), block].filter(Boolean).join('\n\n')
  return next.length <= 8000 ? next : null
}
