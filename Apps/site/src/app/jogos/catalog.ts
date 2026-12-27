import type { Challenge } from './play'

type Game = {
  id: string
  name: string
  skills: string
  goal: string
  together: string
  offline: string
  limit: string
  references: string[]
  pictures: [string, string][]
  demo: Challenge
}

export const games: Game[] = [
  {
    id: 'igual-diferente', name: 'Igual ou Diferente', skills: 'Comparação e vocabulário',
    goal: 'Comparar duas figuras pelo nome, mesmo quando mudam de cor ou tamanho.',
    together: 'Nomeie cada figura devagar e espere. Vale apontar ou olhar para uma delas.',
    offline: 'Procurem dois sapatos de tamanhos diferentes. Que nome serve para os dois?',
    limit: 'Um acerto pode vir de uma diferença visual, sem que a criança tenha dito os nomes.',
    references: ['FA07', 'FA05'],
    pictures: [['slides/bola', 'Bola'], ['slides/casa', 'Casa']],
    demo: {
      mode: 'order', prompt: 'As figuras têm o mesmo nome?', options: ['Igual', 'Diferente'], answer: ['Diferente'],
      hint: 'Uma é redonda e a outra tem telhado. Como se chamam?', explanation: 'Bola e casa têm nomes diferentes.',
    },
  },
  {
    id: 'cena-certa', name: 'Cena Certa', skills: 'Posição e compreensão de frases',
    goal: 'Ligar uma frase ao que acontece na imagem. Em outras cenas, muda quem faz ou recebe uma ação.',
    together: 'Passe o dedo pela borda da caixa. Espere a criança mostrar onde está o gato.',
    offline: 'Esconda um brinquedo debaixo de um pano. Depois deixe a criança escolher um esconderijo.',
    limit: 'Escolher uma frase entre duas opções não mostra como a criança descreveria outra cena.',
    references: ['FA03', 'FA07'],
    pictures: [['jogos/gato_sobre_caixa', 'Gato em cima de uma caixa']],
    demo: {
      mode: 'order', prompt: 'Qual frase combina com a cena?', options: ['O gato está em cima da caixa.', 'O gato está dentro da caixa.'],
      answer: ['O gato está em cima da caixa.'], hint: 'Olhe para a tampa da caixa. Onde o gato está deitado?',
      explanation: 'O gato descansou em cima da caixa.',
    },
  },
  {
    id: 'adivinha', name: 'Adivinha', skills: 'Imagem e significado',
    goal: 'Reconhecer o que aparece no desenho entre alguns nomes possíveis.',
    together: 'Leia as opções em voz alta se fizer sentido. Aceite uma indicação com o dedo ou uma figura de comunicação.',
    offline: 'Imite uma flor se abrindo com as mãos. A criança pode inventar outra mímica para você adivinhar.',
    limit: 'Reconhecer uma palavra entre alternativas é diferente de lembrar dela em uma conversa.',
    references: ['FA04', 'FA05'],
    pictures: [['slides/flor', 'Flor']],
    demo: {
      mode: 'order', prompt: 'O que aparece no desenho?', options: ['Livro', 'Flor', 'Gato'], answer: ['Flor'],
      hint: 'Observe as pétalas em volta do miolo.', explanation: 'É uma flor. Podemos fingir que sentimos o perfume dela.',
    },
  },
  {
    id: 'palavras', name: 'Palavras', skills: 'Sílabas e escrita',
    goal: 'Juntar partes de uma palavra escrita. Também há rodadas com letras e lacunas no aplicativo.',
    together: 'Aponte as peças enquanto lê. Se a criança preferir, ela pode só acompanhar.',
    offline: 'Procurem uma letra do nome da criança em uma embalagem. Desenhem a letra no ar.',
    limit: 'Encaixar as peças pode envolver tentativa e erro. A rodada não estabelece se a criança já lê.',
    references: ['FA06'],
    pictures: [['slides/gato', 'Gato']],
    demo: {
      mode: 'order', prompt: 'Junte as partes de GATO.', options: ['TO', 'GA'], answer: ['GA', 'TO'],
      hint: 'Comece pelo som de GA.', explanation: 'GA e TO, juntos, formam GATO.',
    },
  },
  {
    id: 'memoria-auditiva', name: 'Memória Auditiva', skills: 'Atenção e pares',
    goal: 'Encontrar pares de figuras. No Kids, a voz opcional também pode dizer o nome da carta.',
    together: 'Nesta amostra sem áudio, diga o nome de cada carta aberta. Deixe a criança indicar a próxima.',
    offline: 'Bata uma palma e toque na mesa. Espere a criança inventar um ritmo para você copiar.',
    limit: 'Dá para resolver pelo desenho e pela posição. A pontuação não mede a memória auditiva isoladamente.',
    references: ['FA03', 'FA02'],
    pictures: [['slides/bola', 'Bola'], ['slides/gato', 'Gato']],
    demo: {
      mode: 'pairs', prompt: 'Vire as cartas e encontre os dois pares.', options: ['Bola', 'Gato', 'Gato', 'Bola'],
      hint: 'Duas figuras diferentes. Escolha uma carta para começar outro par.', explanation: 'Uma dupla de gatos e outra de bolas!',
    },
  },
  {
    id: 'monte-a-frase', name: 'Monte a Frase', skills: 'Ações e organização de frases',
    goal: 'Montar uma descrição da cena com as peças disponíveis.',
    together: 'Se a criança mostrar a bola, comente “Ele chutou a bola!”. Dê espaço a outra descrição.',
    offline: 'Role uma bola e espere. Se a criança disser “bola”, experimente ampliar para “A bola rolou!”.',
    limit: 'O jogo aceita uma sequência programada. Outras frases também podem fazer sentido na conversa.',
    references: ['FA04', 'FA07'],
    pictures: [['jogos/menino_chuta_bola', 'Menino chutando uma bola']],
    demo: {
      mode: 'order', prompt: 'Quem faz o quê? Monte a frase.', options: ['a bola', 'chuta', 'O menino'],
      answer: ['O menino', 'chuta', 'a bola'], hint: 'Pense em quem faz a ação, na ação e no objeto, nessa ordem.',
      explanation: 'O menino chuta a bola.',
    },
  },
  {
    id: 'trilha-das-silabas', name: 'Trilha das Sílabas', skills: 'Ritmo e partes da palavra',
    goal: 'Perceber as sílabas e marcar cada uma com um toque.',
    together: 'Diga “banana” no ritmo habitual e depois mais devagar. Ofereça palmas em vez de pedir que a criança repita.',
    offline: 'Escolham um nome conhecido e batam uma palma para cada parte. A criança também pode observar.',
    limit: 'O número de toques não informa como a criança pronunciou a palavra.',
    references: ['FA06'],
    pictures: [['slides/banana', 'Banana']],
    demo: {
      mode: 'beats', prompt: 'Bata uma vez por sílaba de banana.', options: ['Bater', 'Desfazer', 'Conferir'], count: 3,
      hint: 'Experimente falar devagar. Ba • na • na.', explanation: 'São três sílabas em ba • na • na.',
    },
  },
  {
    id: 'casa-das-rimas', name: 'Casa das Rimas', skills: 'Semelhanças sonoras',
    goal: 'Perceber palavras que terminam com sons parecidos.',
    together: 'Diga cada par com o sotaque de casa. A criança pode apenas escutar.',
    offline: 'Finjam que enchem um balão. Digam “balão, leão” e façam uma juba com as mãos.',
    limit: 'A escrita também oferece pistas. A escolha não demonstra discriminação dos sons só pela escuta.',
    references: ['FA06'],
    pictures: [['slides/gato', 'Gato']],
    demo: {
      mode: 'order', prompt: 'O que rima com gato?', options: ['Espelho', 'Pato', 'Mola'], answer: ['Pato'],
      hint: 'Escute o final de “gato”. Que outra palavra termina em “ato”?', explanation: 'Gato e pato terminam com o som de “ato”.',
    },
  },
  {
    id: 'cesto-das-coisas', name: 'Cesto das Coisas', skills: 'Vocabulário e categorias',
    goal: 'Escolher itens de um grupo e perceber o que eles têm em comum.',
    together: 'Pergunte o que levar para um piquenique. Acolha a escolha e explique o critério do cesto de hoje.',
    offline: 'Olhem à volta. Que móveis vocês veem? A criança indica um e o adulto procura outro.',
    limit: 'Uma mesma coisa pode pertencer a vários grupos. Vale conversar sobre outra regra que a criança imaginou.',
    references: ['FA07', 'FA04'],
    pictures: [['slides/banana', 'Banana'], ['slides/gato', 'Gato'], ['jogos/uva', 'Uva']],
    demo: {
      mode: 'basket', prompt: 'Guarde os dois alimentos no cesto.', options: ['Banana', 'Gato', 'Uva'], answer: ['Uva', 'Banana'],
      hint: 'O gato faz parte do grupo dos animais. O que podemos comer?', explanation: 'Uva e banana são alimentos.',
    },
  },
  {
    id: 'antes-e-depois', name: 'Antes e Depois', skills: 'Sequência e narrativa',
    goal: 'Organizar as etapas de uma pequena história.',
    together: 'Mostre a flor. Convide a criança a imaginar como tudo começou, com gestos, palavras ou figuras.',
    offline: 'Durante a leitura de um livro conhecido, façam uma pausa antes de virar a página. O que vem a seguir?',
    limit: 'Ordenar essas três etapas não revela como a criança conta uma história nova.',
    references: ['FA08', 'FA07'],
    pictures: [['slides/flor', 'Flor no fim da história']],
    demo: {
      mode: 'order', prompt: 'Como a flor cresceu? Comece pela primeira etapa.', options: ['Broto', 'Flor', 'Semente'],
      answer: ['Semente', 'Broto', 'Flor'], hint: 'Primeiro plantamos algo pequeno. Depois aparece o verde. A flor vem no fim.',
      explanation: 'Plantamos a semente, surgiu o broto e a flor se abriu.',
    },
  },
  {
    id: 'mapa-dos-bichos', name: 'Mapa dos Bichos', skills: 'Direção e vocabulário espacial',
    goal: 'Planejar um caminho e levar o pássaro até o ninho.',
    together: 'Deixe a criança escolher o caminho. Enquanto o pássaro se move, diga “para baixo” ou “para a direita”.',
    offline: 'Façam uma trilha no ar. Siga com a mão o caminho que a criança indicar.',
    limit: 'É possível explorar por tentativa. Chegar ao ninho não mede a compreensão de uma instrução verbal.',
    references: ['FA03', 'FA07'],
    pictures: [['jogos/passaro', 'Pássaro']],
    demo: {
      mode: 'map', prompt: 'Leve o pássaro até o ninho.', options: ['Cima', 'Esquerda', 'Direita', 'Baixo'],
      hint: 'Esse é o limite do mapa. Tente outra direção.', explanation: 'O pássaro chegou ao ninho! Há mais de um caminho.',
    },
  },
]
