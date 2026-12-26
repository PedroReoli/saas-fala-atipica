export const islands = [
  {
    name: 'Jardim das sementes',
    prompt: 'Uma sementinha apareceu no caminho. Onde vamos plantar?',
    choices: [
      {
        action: 'No jardim',
        line: 'A terra está seca. Você ouve as folhas balançando.',
        endings: [
          ['Pegar o regador', 'A água molhou a terra. A sementinha ganhou uma casa fresquinha!'],
          ['Pedir ajuda', 'Vocês regaram juntos. Uma borboleta veio visitar!'],
        ],
      },
      {
        action: 'No vaso',
        line: 'O vaso está pronto. Qual vai ser o cantinho dele?',
        endings: [
          ['Perto da janela', 'A luz entrou pela janela. O vaso ganhou um banho de sol.'],
          ['Na varanda', 'Um passarinho pousou ao lado do vaso. Ele trouxe outra semente!'],
        ],
      },
    ],
  },
  {
    name: 'Baía das conchas',
    prompt: 'Na areia há uma trilha de conchas. O que você quer fazer?',
    choices: [
      {
        action: 'Seguir a trilha',
        line: 'A trilha leva até um castelo. Uma torre está faltando!',
        endings: [
          ['Fazer uma torre', 'A torre ficou redondinha. Uma bandeira de folha balança lá em cima!'],
          ['Desenhar uma porta', 'A porta ficou enorme. Até uma tartaruga entrou no desenho!'],
        ],
      },
      {
        action: 'Escutar o mar',
        line: 'Uma onda faz chuá. Outra faz chuá, chuá. E agora?',
        endings: [
          ['Imitar a onda', 'O mar respondeu com outra onda. Vocês fizeram uma canção!'],
          ['Ficar em silêncio', 'Bem devagar, uma conchinha apareceu na areia.'],
        ],
      },
    ],
  },
  {
    name: 'Vale das estrelas',
    prompt: 'Anoiteceu no vale. Há um pontinho brilhando. O que pode ser?',
    choices: [
      {
        action: 'Uma estrela',
        line: 'Outros pontos surgem no céu. Vamos ligar os pontos?',
        endings: [
          ['Desenhar um peixe', 'O peixe de estrelas parece nadar no céu!'],
          ['Desenhar um barco', 'O barco virou um desenho de luz entre as nuvens.'],
        ],
      },
      {
        action: 'Um vaga-lume',
        line: 'Uma pequena luz passa pela grama. Vamos observar?',
        endings: [
          ['Sentar na grama', 'Mais luzinhas se aproximam. O jardim ganhou uma dança de luz.'],
          ['Olhar da janela', 'O vaga-lume pousou numa folha e ficou ali, bem pertinho.'],
        ],
      },
    ],
  },
  {
    name: 'Estação dos trens',
    prompt: 'O trem vai sair. Quem vem com a gente?',
    choices: [
      {
        action: 'O coelho',
        line: 'O coelho trouxe uma mala cheia de cenouras. Onde ela cabe?',
        endings: [
          ['Debaixo do banco', 'O coelho guardou a mala e esticou as orelhas para ouvir o apito!'],
          ['No bagageiro', 'A mala ficou lá em cima. Pela janela, vocês viram uma horta enorme!'],
        ],
      },
      {
        action: 'A tartaruga',
        line: 'Ela gosta de viajar devagar. O que podemos fazer juntos?',
        endings: [
          ['Contar as pontes', 'Uma, duas, três! Na última ponte o trem fez um barulhinho de tambor.'],
          ['Acenar na janela', 'A tartaruga acenou para as vacas. Uma delas respondeu com um muuu!'],
        ],
      },
    ],
  },
  {
    name: 'Feira das frutas',
    prompt: 'A feira abriu e o carrinho está vazio. O que vamos escolher?',
    choices: [
      {
        action: 'Frutas amarelas',
        line: 'Uma banana e um abacaxi estão na banca. Qual vai primeiro?',
        endings: [
          ['A banana', 'A banana parecia um sorriso. A dona da banca sorriu também!'],
          ['O abacaxi', 'A coroa do abacaxi apareceu por cima do carrinho. Viva o rei da feira!'],
        ],
      },
      {
        action: 'Frutas vermelhas',
        line: 'Que cheirinho bom de morango! Para quem vamos levar?',
        endings: [
          ['Para uma amiga', 'Sua amiga trouxe maçãs. Vocês montaram uma salada toda vermelha!'],
          ['Para a família', 'Na mesa, os morangos viraram o nariz de uma carinha de frutas.'],
        ],
      },
    ],
  },
] as const
export const decor = ['Flores', 'Pipa', 'Borboletas', 'Sem enfeite']
export const skies = ['Manhã', 'Entardecer', 'Noite']
