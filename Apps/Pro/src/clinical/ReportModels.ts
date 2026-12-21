// Perguntas ficam no editor. Apenas títulos e respostas escolhidos integram o resumo.
export const models = [
  {
    name: 'Psicologia',
    sections: [
      ['Objetivo do encontro', 'Que objetivo foi combinado com a família?'],
      ['Participação observada', 'Como a criança expressou uma preferência ou pediu uma pausa?'],
      ['Acordos para o próximo encontro', 'Qual combinação a família autorizou registrar?'],
    ],
  },
  {
    name: 'Fonoaudiologia',
    sections: [
      ['Situação de comunicação', 'Em que brincadeira ou conversa a comunicação aconteceu?'],
      ['Formas de expressão', 'Que gestos, imagens, sons ou palavras a criança usou?'],
      ['Apoio à comunicação', 'Qual recurso foi experimentado e como a criança respondeu?'],
    ],
  },
  {
    name: 'Terapia ocupacional',
    sections: [
      ['Atividade da rotina', 'Que parte da rotina a criança e a família escolheram explorar?'],
      ['Participação na tarefa', 'Quais etapas a criança realizou e em quais pediu ajuda?'],
      ['Adaptações do ambiente', 'O que foi ajustado no espaço ou nos materiais? Qual foi a resposta?'],
    ],
  },
  {
    name: 'Pedagogia',
    sections: [
      ['Objetivo de aprendizagem', 'Que habilidade foi trabalhada e com qual material?'],
      ['Produção da criança', 'Qual exemplo de realização mostra o que aconteceu?'],
      ['Próxima proposta', 'Como a atividade poderá ser retomada na escola?'],
    ],
  },
  {
    name: 'Psicopedagogia',
    sections: [
      ['Desafio de aprendizagem', 'Qual tarefa foi proposta e em que contexto?'],
      ['Estratégias da criança', 'Como a criança organizou a tarefa e conferiu o resultado?'],
      ['Mediação experimentada', 'Que apoio foi oferecido e o que mudou durante a tarefa?'],
    ],
  },
] as const

export const summaryLimit = 4000

export function appendSection(summary: string, heading: string, text: string) {
  if (!heading.trim() || !text.trim() || heading.length > 80 || /[\r\n]/.test(heading)) return null
  const result = [summary.trimEnd(), heading.trim() + '\n' + text.trim()].filter(Boolean).join('\n\n')
  return result.length <= summaryLimit ? result : null
}

export const topics = models.flatMap(model =>
  model.sections.map(([title, prompt]) => ({ title, prompt, area: model.name })),
)

// Persistimos apenas títulos do catálogo fechado. Observações, nomes e textos livres ficam fora.
export function selectedTopics(raw: string | null): string[] {
  if (!raw || raw.length > 2000) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value) || value.length > topics.length ||
      value.some(title => !topics.some(topic => topic.title === title))) return []
    return [...new Set<string>(value)]
  } catch {
    return []
  }
}
