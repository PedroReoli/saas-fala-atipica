import type { GameId } from './types'

// Convites opcionais para brincar em dupla. Nenhuma resposta é coletada.
export const together = {
  'igual-diferente': [
    'Encontrem duas coisas com o mesmo nome e cores diferentes. Podem apontar!',
    'Uma pessoa faz uma pose. A outra copia e muda só uma coisa. O que mudou?',
  ],
  'cena-certa': [
    'Faça de conta que está pulando corda. Quem está com você consegue adivinhar a ação?',
    'Escondam uma mão embaixo da mesa. Agora mostrem a mão em cima da mesa.',
  ],
  adivinha: [
    'Quem faz miau? Mostre com um gesto ou faça o som. Agora é sua vez de dar uma pista!',
    'Escolha uma coisa por perto. Dê uma pista com as mãos para alguém adivinhar.',
  ],
  palavras: [
    'Bola e banana começam com B. Procurem essa letra em uma embalagem.',
    'Desenhem no ar a primeira letra de um nome que vocês conhecem.',
  ],
  'memoria-auditiva': [
    'Uma pessoa bate palmas e toca o nariz. A outra repete na mesma ordem. Troquem de vez!',
    'Escolham dois sons de animais. Uma pessoa faz a sequência e a outra repete.',
  ],
  'monte-a-frase': [
    'Alguém começa com “O gato…”. Complete a história com uma palavra ou um gesto.',
    'Uma pessoa faz um movimento. A outra conta quem fez e o que aconteceu.',
  ],
  'trilha-das-silabas': [
    'Façam dois toques para bo-la. Quantos toques tem o seu nome?',
    'Batam palmas para ba-na-na. Agora alguém escolhe outra fruta.',
  ],
  'casa-das-rimas': [
    'Gato, pato, sapato! Inventem uma palavra com o mesmo final. Pode ser de faz de conta.',
    'Quem rima com balão, leão ou gato? Façam a cara do bicho que escolheram.',
  ],
  'cesto-das-coisas': [
    'Que móveis há por perto? Cada pessoa aponta um de cada vez.',
    'Imaginem um piquenique. O que dá para comer? Cada pessoa escolhe uma coisa.',
  ],
  'antes-e-depois': [
    'Mostrem com gestos como uma semente vira uma flor. O que aparece primeiro?',
    'Façam de conta que vão lavar as mãos. O que vem antes de secar?',
  ],
  'mapa-dos-bichos': [
    'Façam um pássaro com a mão. Alguém indica o caminho até o ninho com gestos.',
    'Movam um dedo para cima e depois para o lado. Troquem de vez e inventem outro caminho.',
  ],
} as const satisfies Record<GameId, readonly [string, string]>
