export const routines = [
  {
    title: 'No lanche',
    start: 'Repare no que chamou a atenção da criança. Se for a banana, comente “Banana!” e faça uma pausa. Sirva o lanche normalmente.',
    gesture: 'Se apontou para a banana ou escolheu a figura dela, responda “Você quer banana” e acolha a escolha.',
    word: 'Se disse “banana”, você pode acrescentar “Banana madura!” e seguir o lanche.',
  },
  {
    title: 'Ao brincar',
    start: 'Siga a brincadeira que a criança escolheu. Se ela rolar uma bola, role de volta e espere.',
    gesture: 'Se estendeu as mãos, diga “Lá vai!” e role a bola. Deixe que ela decida se quer outra vez.',
    word: 'Se disse “bola”, experimente “A bola rolou!” enquanto acompanham o movimento.',
  },
  {
    title: 'Ao ler juntos',
    start: 'Deixe a criança escolher uma página. Acompanhe o que ela observa, comente um detalhe e faça uma pausa.',
    gesture: 'Se mostrou um gato no livro ou na prancha de comunicação, comente “O gato!” e dê tempo para ela continuar.',
    word: 'Se disse “gato”, acrescente algo que aparece na página, como “O gato dorme”.',
  },
] as const

export const responses = [
  ['gesture', 'Mostrou com gesto ou símbolo'],
  ['word', 'Usou uma palavra'],
  ['pause', 'Preferiu parar ou observar'],
] as const

export function reply(routine: typeof routines[number], response: typeof responses[number][0]) {
  if (response === 'pause') return 'Tudo bem parar. Acompanhe em silêncio ou mude de atividade se a criança quiser.'
  return routine[response]
}
