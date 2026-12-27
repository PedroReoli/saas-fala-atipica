import Link from 'next/link'
import { contact, email } from '@/contact'
import { metadata as describe } from '@/publication'
import styles from './collaboration.module.css'

export const metadata = describe('/colaboradores/', 'Colabore com o FalaAtípica',
  'Profissionais, educadores e pesquisadores podem propor revisões de jogos, orientações para famílias e estudos com exemplos fictícios.')

export default function Collaborators() {
  return (
    <>
      <section className="hero">
        <div className="wrap section prose">
          <p className="eyebrow">Colaboradores · Convite aberto</p>
          <h1>Que parte da brincadeira você mudaria?</h1>
          <p>
            Uma palavra difícil na orientação, um desenho que permite duas leituras ou
            uma pergunta de pesquisa já são bons pontos de partida. Escolha um exemplo
            do FalaAtípica e conte a Pedro como você o revisaria.
          </p>
          <Link className="button" href="/jogos/">Explorar os jogos →</Link>
        </div>
      </section>
      <section className="wrap section">
        <h2>Três formas de contribuir</h2>
        <div className={styles.paths}>
          <article>
            <h3>Na clínica</h3>
            <p>Em uma brincadeira de escolha, a criança aponta em vez de falar. Como o adulto pode acolher esse gesto? Sugira uma frase para a família experimentar.</p>
            <Link className="text-link" href="/ciencia/">Consultar as referências →</Link>
          </article>
          <article>
            <h3>Na escola</h3>
            <p>Imagine uma turma que divide um aparelho. Em qual momento ficaria difícil esperar a vez? Descreva uma adaptação que também funcione sem tela.</p>
            <Link className="text-link" href="/parcerias/">Propor um piloto →</Link>
          </article>
          <article>
            <h3>Na pesquisa</h3>
            <p>Uma pessoa adulta consegue interpretar a orientação do jogo sem ajuda? Proponha uma tarefa, diga o que observaria e explique os limites dessa observação.</p>
            <Link className="text-link" href="/pesquisa/">Conhecer a pesquisa →</Link>
          </article>
        </div>
      </section>
      <section className="showcase">
        <div className="wrap section prose">
          <h2>Como enviar uma ideia</h2>
          <p>
            Informe sua área de atuação, a tela ou atividade escolhida e sua sugestão.
            Se tiver um artigo de apoio, inclua o link ou DOI.
            <strong> Use somente situações fictícias.</strong> Deixe de fora nomes,
            imagens, prontuários e relatos identificáveis de crianças e famílias.
          </p>
          <p>
            A conversa inicial não autoriza coleta de dados nem acesso a contas.
            Estudos com participantes precisam de planejamento e análise ética próprios.
          </p>
          <a className="button" href={contact('collaboration')}>Preparar proposta por e-mail ↗</a>
          <p>O botão abre um rascunho. Você escolhe se quer enviar. Se preferir, escreva para {email}.</p>
          <Link className="text-link" href="/confianca/">Como funcionam os acessos →</Link>
        </div>
      </section>
    </>
  )
}
