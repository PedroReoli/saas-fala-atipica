import type { GameId } from './types'

// Convites opcionais para brincar em dupla. Nenhuma resposta é coletada.
// FA04 inspira a espera e a expansão na rotina. FA05 orienta preservar gestos e figuras.
// Adaptamos esses princípios, sem atribuir o efeito de uma intervenção aos convites do app.
export const together = {
  'igual-diferente': [
    'Encontrem duas coisas com o mesmo nome. Se a criança apontar um copo, o adulto pode mostrar outro. “Dois copos!”',
    'Uma pessoa faz uma pose. A outra pode copiar e mudar um gesto. Façam uma pausa para ver se alguém quer continuar.',
  ],
  'cena-certa': [
    'A criança pode apontar um brinquedo. O adulto acompanha a brincadeira e conta o que vê. “O carro subiu!”',
    'Escondam a mão debaixo da mesa. Esperem um pouco. Se a mão subir, o adulto pode dizer “A mão subiu!”',
  ],
  adivinha: [
    'O adulto imita um gato. Façam uma pausa. Se a criança fizer um gesto, o adulto pode imitá-lo também.',
    'Escolham algo por perto. Um gesto pode ser a pista. O adulto tenta adivinhar e espera um sinal da criança.',
  ],
  palavras: [
    'A criança pode apontar uma letra numa embalagem. O adulto mostra outra igual ou desenha a letra no ar.',
    'Escolham um nome querido. O adulto desenha a primeira letra no ar. A criança pode acompanhar com o dedo.',
  ],
  'memoria-auditiva': [
    'Uma palma, depois um toque na mesa. Façam uma pausa. A criança pode inventar outro ritmo para o adulto copiar.',
    'A criança escolhe um bicho por gesto ou figura. O adulto imita o som e espera. Vale só escutar.',
  ],
  'monte-a-frase': [
    'Se a criança apontar uma bola, o adulto pode dizer “A bola rolou!” e esperar. Vale responder com um gesto.',
    'Se a criança disser ou mostrar “mais”, o adulto pode ampliar a ideia. “Mais bolhas!” Façam de conta que sopram.',
  ],
  'trilha-das-silabas': [
    'Escolham um nome. O adulto marca cada pedacinho com um toque, como em A-na. A criança pode só observar.',
    'A criança pode indicar uma fruta. O adulto bate uma palma por pedacinho do nome, como em ba-na-na.',
  ],
  'casa-das-rimas': [
    'O adulto brinca com “gato, pato, sapato” e faz uma pausa. A criança pode escolher um deles com uma mímica.',
    'Façam um balão imaginário. O adulto diz “balão, leão”. A criança pode fazer uma juba com as mãos.',
  ],
  'cesto-das-coisas': [
    'A criança pode indicar um móvel. O adulto mostra outro do mesmo grupo. “Uma cadeira e uma mesa. São móveis!”',
    'Imaginem um piquenique. Se a criança escolher uma fruta por gesto ou figura, o adulto pode incluir outra fruta.',
  ],
  'antes-e-depois': [
    'Uma mão fechada vira semente. Esperem. Quando a mão se abrir, o adulto pode contar “A semente virou flor!”',
    'Ao lavar as mãos, o adulto comenta uma ação e espera. A criança pode mostrar o próximo passo com um gesto.',
  ],
  'mapa-dos-bichos': [
    'A criança pode indicar o ninho com um gesto. O adulto faz um pássaro com a mão e segue o caminho até lá.',
    'Façam uma trilha com o dedo. O adulto segue a direção que a criança indicar e comenta “Para cima!” ou “Para baixo!”',
  ],
} as const satisfies Record<GameId, readonly [string, string]>
