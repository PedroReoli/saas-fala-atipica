export const ideas = [
  ['igual-diferente', 'Comparar detalhes', 'Escolham duas meias e procurem uma semelhança. Vale mostrar com a mão ou aproximar as peças.'],
  ['cena-certa', 'Representar uma cena', 'Observem uma ilustração e escolham um gesto para imitar juntos. Deixe a criança escolher quando trocar.'],
  ['adivinha', 'Explorar pistas', 'Escondam um objeto de uso cotidiano e deem uma pista por vez. Se preferirem, revelem o objeto juntos.'],
  ['palavras', 'Expressar uma escolha', 'Ofereça dois objetos conhecidos. Espere uma escolha por gesto, olhar, figura ou palavra e acompanhe a brincadeira.'],
  ['memoria-auditiva', 'Explorar sons da casa', 'Com o volume confortável, escutem um som da casa. Se houver interesse, tentem reproduzi-lo juntos.'],
  ['monte-a-frase', 'Contar uma pequena história', 'Escolham um personagem e uma ação. Cada pessoa acrescenta uma ideia por gesto, desenho ou palavra.'],
  ['trilha-das-silabas', 'Brincar com o ritmo', 'Escolham uma palavra e acompanhem seus pedaços com toques leves na mesa. Experimentem repetir devagar.'],
  ['casa-das-rimas', 'Perceber finais parecidos', 'Brinquem com gato e pato. Procurem objetos ou imagens com outros nomes que terminem de forma parecida.'],
  ['cesto-das-coisas', 'Agrupar objetos', 'Ao guardar brinquedos, deixe a criança escolher o que vai junto. Explorem outras maneiras de organizar.'],
  ['antes-e-depois', 'Organizar uma sequência', 'Desenhem duas etapas da rotina e escolham qual vem primeiro. Usem as imagens como lembrete se ajudar.'],
  ['mapa-dos-bichos', 'Relacionar bichos e ambientes', 'Escolham um bicho de brinquedo e inventem um lugar onde ele poderia morar. Vale desenhar ou apontar.'],
].map(([game, goal, guidance]) => ({ game, goal, guidance }))

type Row = { playedAt: string; correct: number; wrong: number }

export function comparePeriods(rows: Row[], total: number, now: Date, length: 7 | 30) {
  const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  const oldest = Math.min(...rows.map(row => Date.parse(row.playedAt)))
  return [1, 0].map(index => {
    const start = day(1 - (index + 1) * length)
    const end = day(1 - index * length)
    const included = rows.filter(row => {
      const at = Date.parse(row.playedAt)
      return at >= +start && at < +end && at <= +now
    })
    const partial = total > rows.length && oldest >= +start
    const attempts = included.reduce((sum, r) => sum + r.correct + r.wrong, 0)
    const correct = included.reduce((sum, r) => sum + r.correct, 0)
    return { start, last: new Date(+end - 1), count: included.length, partial, correct, attempts }
  })
}

const observations = new Map([
  ['igual-diferente', 'A criança relacionou figuras. Observe se também agrupa dois objetos diferentes com o mesmo nome, sem a pista da cor.'],
  ['cena-certa', 'A escolha pode usar pistas da cena. Experimente a mesma relação espacial ou ação com outro brinquedo.'],
  ['adivinha', 'Reconhecer uma alternativa difere de nomear espontaneamente. Observe como a criança indica o objeto em outra situação.'],
  ['palavras', 'Completar letras pode depender de leitura ou de pistas visuais. Observe separadamente o uso da palavra na rotina.'],
  ['memoria-auditiva', 'Os pares podem ser encontrados sem som. O resultado não isola audição nem memória auditiva.'],
  ['monte-a-frase', 'A ordem dos blocos é predefinida. Acolha outras descrições da cena, inclusive com gestos ou símbolos.'],
  ['trilha-das-silabas', 'Os toques registram uma contagem. Não informam como a criança pronunciou a palavra.'],
  ['casa-das-rimas', 'Texto e figuras podem ajudar. Confira a pronúncia regional antes de interpretar uma escolha diferente.'],
  ['cesto-das-coisas', 'O jogo usa categorias predefinidas. Observe outras formas coerentes de agrupar objetos da casa.'],
  ['antes-e-depois', 'O jogo aceita uma sequência. Observe outra rotina e acolha formas diferentes de contar o que aconteceu.'],
  ['mapa-dos-bichos', 'Seguir setas pode ser uma estratégia visual. Explore posições com objetos reais e observe como a criança participa.'],
])

export function observationFor(game: string) {
  return observations.get(game) ?? 'Confira a regra da atividade e o apoio oferecido antes de interpretar os acertos.'
}
