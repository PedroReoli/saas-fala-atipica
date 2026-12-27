import Link from 'next/link'
import sources from '@/references.json'
import { metadata as describe } from '@/publication'

export const metadata = describe(
  '/ciencia/', 'Ciência e brincadeira | FalaAtípica',
  'Conheça os estudos sobre comunicação infantil, a participação da família e os limites da evidência para os jogos do FalaAtípica.',
)

const questions = [
  ['Falar e se comunicar são a mesma coisa?',
    'Uma criança pode entender um pedido e responder com um gesto. Produzir sons, entender palavras e expressar uma ideia são habilidades diferentes. Se algo preocupa a família, vale conversar com o pediatra ou fonoaudiólogo sobre linguagem e audição. O jogo não faz essa avaliação.', 'FA09', 'FA11'],
  ['E se a resposta vier sem palavras?',
    'Na comunicação aumentativa e alternativa (CAA), gestos, figuras e recursos com voz podem ampliar as formas de se expressar. Se a criança aponta para a bola, você pode dizer “a bola!” e entregá-la. A prancha precisa fazer sentido para quem vai usá-la.', 'FA05', 'FA23'],
  ['Como respeitar a neurodiversidade?',
    'Duas crianças podem gostar do mesmo jogo e precisar de ritmos diferentes. No FalaAtípica, a proposta é seguir o interesse da criança, aceitar uma pausa e reconhecer a recusa. Evite exigir contato visual ou repetição para continuar a brincadeira.', 'FA22', 'FA17'],
  ['Qual é o papel de quem brinca junto?',
    'Se a criança escolhe um gato no livro, siga a pista. Comente “ele está escondido” e espere. Ela pode virar a página ou procurar o gato. Esse espaço para tomar a iniciativa é uma das razões para sugerirmos brincadeiras fora da tela.', 'FA03', 'FA04', 'FA08'],
  ['O que um acerto revela?',
    'Ele mostra o que aconteceu naquela rodada, com aquelas figuras e aquela ajuda. Para saber se a criança usa uma palavra em outro contexto, observe também uma situação diferente, como pedir o brinquedo durante o banho. Não deduza progresso clínico pela pontuação.', 'FA02', 'FA01'],
]

export default function Science() {
  return <article>
    <div className="hero">
      <div className="wrap section split research-start">
        <div>
          <p className="eyebrow">Ciência · Guia para famílias e equipes</p>
          <h1>O que um jogo pode <em>nos contar?</em></h1>
        </div>
        <div>
          <p className="lead">Imagine que a criança escolheu a figura de uma bola. E agora? O que você faz depois do toque pode abrir uma conversa.</p>
          <div className="actions">
            <a className="button" href="#fontes">Consultar {sources.length} referências</a>
            <Link className="text-link" href="/jogos/">Experimentar os jogos →</Link>
          </div>
        </div>
      </div>
    </div>
    <div className="wrap section research-notes">
      {questions.map(([question, answer, ...ids]) => <section key={question}>
        <h2>{question}</h2>
        <div>
          <p>{answer}</p>
          <div className="research-tags">{ids.map(id => <a key={id} href={'#' + id}>Fonte {id}</a>)}</div>
        </div>
      </section>)}
    </div>
    <section className="research-sources" id="fontes">
      <div className="wrap section">
        <p className="eyebrow">Bibliografia comentada</p>
        <h2>De onde vêm essas escolhas?</h2>
        <p>Selecionamos trabalhos pela pergunta, população e método. Na atualização, priorizamos os últimos quatro anos e mantivemos fontes anteriores quando úteis. A força indicada é uma avaliação editorial para cada uso. Não fizemos uma revisão sistemática nem aplicamos a escala GRADE.</p>
        <p>O <Link href="/pesquisa/">estudo do protótipo</Link> documenta a origem do projeto. As demais fontes ajudam a planejar atividades. Ainda precisamos avaliar os jogos atuais com famílias e equipes.</p>
        <ol className="research-list">
          {sources.map(source => <li key={source.id} id={source.id}>
            <p className="eyebrow">{source.id} · {source.kind} · {source.year}</p>
            <h3><a href={source.url}>{source.title} ↗</a></h3>
            <p>{source.authors}{source.doi && <> · DOI {source.doi}</>}</p>
            <p><strong>{source.strength}</strong> {source.limit}</p>
            <small>Conferência editorial em <time dateTime={source.reviewed}>{source.reviewed.split('-').reverse().join('/')}</time></small>
          </li>)}
        </ol>
        <Link className="button" href="/colaboradores/">Sugerir uma revisão</Link>
      </div>
    </section>
  </article>
}
