import { ideas } from './activityLibrary.ts'

export const supports = [
  { name: 'Gesto ou símbolo', example: 'Se a criança apontar ou escolher um símbolo, acompanhe a escolha e comente o que aconteceu.' },
  { name: 'Palavra ou sinal', example: 'Se a criança usar uma palavra ou sinal, acrescente um detalhe no idioma de casa. Não é preciso repetir.' },
  { name: 'Observação e pausa', example: 'Mostre uma vez e espere. A criança pode só observar ou mudar de ideia.' },
] as const

export const closing = 'Se a criança quiser parar, acolha a pausa. Mantenha disponível a forma de comunicação que ela usa.'
export const reflection = 'O que despertou interesse? Como a criança participou? Que ajuda foi oferecida?'

export function invitation(game: string, support: string) {
  const idea = ideas.find(item => item.game === game)
  const choice = supports.find(item => item.name === support)
  if (!idea || !choice) return ''
  return [idea.goal, idea.guidance, choice.example, closing, 'Para conversar no próximo encontro', reflection].join('\n')
}

export const guidanceLimit = 2000
export function appendInvitation(current: string, addition: string) {
  if (!addition || current.includes(addition)) return null
  const text = [current.trimEnd(), addition].filter(Boolean).join('\n\n')
  return text.length <= guidanceLimit ? text : null
}

// A folha aceita só chaves do catálogo. Nenhum campo do prontuário é recebido.
export function handouts(game?: string) {
  return ideas.filter(item => game === undefined || item.game === game)
    .map(({ goal, guidance }) => ({ goal, guidance, closing, reflection }))
}
