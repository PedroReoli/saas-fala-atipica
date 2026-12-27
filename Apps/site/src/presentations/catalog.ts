export const audiences = {
  projeto: { name: 'O projeto', title: 'Do TCC à rotina de uma família', icon: 'flor', tone: 'blue' },
  familias: { name: 'Pais e responsáveis', title: 'O que fazer depois do jogo?', icon: 'gato', tone: 'gold' },
  instituicoes: { name: 'Escolas e clínicas', title: 'Uma turma, muitos cuidados', icon: 'casa', tone: 'mint' },
  psicologos: { name: 'Psicólogos', title: 'Da sessão à devolutiva', icon: 'frase', tone: 'rose' },
}
export type Audience = keyof typeof audiences
export const ids = Object.keys(audiences) as Audience[]
