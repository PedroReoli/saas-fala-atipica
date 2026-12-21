import type { Challenge } from './rounds'

export const initial = {
  index: 0, correct: 0, wrong: 0, hints: 0, retry: false, solved: false, selected: [] as number[],
}

type Move = { type: 'choose'; index: number } | { type: 'undo' | 'check' | 'hint' | 'next' }

export function play(rounds: Challenge[], state: typeof initial, move: Move) {
  const round = rounds[state.index]
  const { selected, solved } = state
  if (solved) {
    if (move.type !== 'next' || state.index + 1 === rounds.length) return state
    return { ...initial, index: state.index + 1, correct: state.correct, wrong: state.wrong }
  }
  if (move.type === 'hint') return { ...state, hints: Math.min(2, state.hints + 1) }
  if (move.type === 'undo') return { ...state, selected: selected.slice(0, -1) }
  if (move.type === 'next') return state

  let response: number[]
  if (move.type === 'choose') {
    if (!round.choices[move.index] || selected.includes(move.index)) return state
    response = [...selected, move.index]
    if (round.word) return response.length <= round.answer.length ? { ...state, selected: response } : state
  } else {
    if (!round.word || selected.length !== round.answer.length) return state
    response = selected
  }

  const success = round.answer.every((piece, i) => piece === round.choices[response[i]])
  // A primeira resposta conta uma vez. Repetir e receber ajuda não penaliza a criança.
  return {
    ...state,
    correct: state.correct + Number(success && !state.retry),
    wrong: state.wrong + Number(!success && !state.retry),
    retry: !success,
    solved: success,
    hints: success ? 0 : Math.min(2, state.hints + 1),
    selected: success ? response : [],
  }
}
