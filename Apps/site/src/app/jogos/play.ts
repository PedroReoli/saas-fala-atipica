// Amostras fixas para adultos. O site não envia jogadas e não reproduz o placar do Kids.
export type Challenge = {
  prompt: string
  options: string[]
  hint: string
  explanation: string
} & (
  | { mode: 'order' | 'basket'; answer: string[] }
  | { mode: 'beats'; count: number }
  | { mode: 'pairs' | 'map' }
)

export type Progress = {
  selected: number[]
  open: number[]
  position: number
  beats: number
  feedback: string
  done: boolean
}

export const start: Progress = { selected: [], open: [], position: 0, beats: 0, feedback: '', done: false }

export function play(task: Challenge, state: Progress, index: number): Progress {
  const choice = task.options[index]
  if (state.done || !choice || state.selected.includes(index)) return state
  const selected = [...state.selected, index]
  const next = (done: boolean, feedback: string, change: Partial<Progress> = {}) =>
    ({ ...state, ...change, done, feedback: done ? 'Isso! ' + task.explanation : feedback })

  switch (task.mode) {
    case 'pairs': {
      const open = state.open.length === 2 ? [] : state.open
      if (open.includes(index)) return state
      if (!open.length) return next(false, choice + '. Escolha outra carta.', { open: [index] })
      if (task.options[open[0]] !== choice) return next(false, choice + '. ' + task.hint, { open: [...open, index] })
      return next(selected.length + 1 === task.options.length, 'Par de ' + choice.toLowerCase() + '! Procure o outro par.', {
        selected: [...selected, ...open], open: [],
      })
    }
    case 'map': {
      const paths: Record<string, number[]> = {
        Cima: [0, 1, 0, 1], Esquerda: [0, 0, 2, 2], Direita: [1, 1, 3, 3], Baixo: [2, 3, 2, 3],
      }
      const position = paths[choice][state.position]
      if (position === state.position) return next(false, task.hint)
      return next(position === 3, 'Pássaro ' + locations[position] + '.', { position })
    }
    case 'beats': {
      if (choice === 'Conferir') return next(state.beats === task.count, task.hint)
      const beats = state.beats + (choice === 'Bater' ? 1 : -1)
      if (beats < 0) return next(false, 'Ainda não há batidas.')
      if (beats > 5) return next(false, 'Chegou a cinco batidas. Desfaça ou confira.')
      return next(false, beats + (beats === 1 ? ' batida.' : ' batidas.'), { beats })
    }
    case 'order':
    case 'basket': {
      const valid = task.mode === 'basket' ? task.answer.includes(choice) : task.answer[state.selected.length] === choice
      if (!valid) return next(false, task.hint)
      return next(selected.length === task.answer.length, 'Escolha a próxima peça.', { selected })
    }
  }
}

export const locations = ['no alto à esquerda', 'no alto à direita', 'embaixo à esquerda', 'embaixo à direita']
