import Image from 'next/image'
import Link from 'next/link'
import { metadata as describe } from '@/publication'

export const metadata = describe(
  '/pesquisa/', 'Do TCC à pesquisa com famílias | FalaAtípica',
  'Veja como surgiu o protótipo no UniFOA, leia o artigo de Pedro Lucas e Venicio Siqueira Filho e conheça as próximas perguntas da pesquisa.',
)

export default function Research() {
  return <article>
    <div className="hero">
      <div className="wrap section split story">
        <div>
          <p className="eyebrow">Pesquisa · Volta Redonda, RJ</p>
          <h1>Da sala de aula à <em>rotina da família.</em></h1>
          <p className="lead">O que acontece depois que a criança fecha o jogo? Essa pergunta liga o trabalho de conclusão de curso à versão de hoje.</p>
        </div>
        <figure>
          <Image src="/images/pedro-falaatipica.png" width={1024} height={512} priority
            alt="Pedro Lucas apresenta o FalaAtípica diante da projeção do projeto." />
          <figcaption>Pedro Lucas Reis de Oliveira Sousa, criador do projeto.</figcaption>
        </figure>
      </div>
    </div>
    <div className="wrap section research-notes">
      <section>
        <h2>O ponto de partida</h2>
        <div>
          <p>A experiência de acompanhar uma prima com atraso de fala levou Pedro ao tema do TCC de Sistemas de Informação no UniFOA. A professora Lú Jasmin contribuiu com a acessibilidade das telas e o professor Venício, com a documentação dos fluxos.</p>
          <Link className="text-link" href="/sobre/">Conhecer a trajetória de Pedro →</Link>
        </div>
      </section>
      <section>
        <h2>O artigo do projeto</h2>
        <div>
          <p><strong>FalaAtípica: tecnologia assistiva para crianças com atraso de fala</strong>, de Pedro Lucas Reis de Oliveira Sousa e Venicio Siqueira Filho. Tudo é Ciência, edição 4 de 2025, publicado em 16 de janeiro de 2026.</p>
          <p>A publicação disponível é o artigo. A íntegra da monografia do TCC ainda não está disponível aqui para comparar as bibliografias.</p>
          <div className="research-tags">
            <a href="https://conferencias.unifoa.edu.br/tc/article/download/2519/2147/5471">Ler o artigo em PDF ↗</a>
            <a href="https://doi.org/10.47385/tudoeciencia.2519.2025">DOI 10.47385/tudoeciencia.2519.2025 ↗</a>
          </div>
        </div>
      </section>
      <section>
        <h2>O que foi observado?</h2>
        <div>
          <p>O trabalho reúne pesquisa bibliográfica, desenvolvimento de um protótipo e testes de usabilidade. Os responsáveis relataram interesse nas figuras e pediram mais opções de vocabulário. Veja o método na página 3, os resultados nas páginas 4 e 5 e as referências nas páginas 6 e 7.</p>
          <p>Sem descrição suficiente da amostra, grupo de comparação e medidas antes e depois, esses relatos não permitem atribuir mudanças na fala ao aplicativo.</p>
        </div>
      </section>
      <section>
        <h2>As seis referências originais</h2>
        <div>
          <p>A bibliografia do artigo reúne dois livros atribuídos a Mayra Gaiato, um dispositivo da Tobii Dynavox descrito pela Civiam e três trabalhos sobre inclusão escolar, análise do comportamento e tecnologia assistiva. Eles ajudam a entender as escolhas da primeira versão.</p>
          <p>A identificação da edição de <cite>Manual do autismo</cite> ainda precisa de confirmação. Mantemos essa lista histórica separada dos <Link href="/ciencia/#fontes">estudos e orientações da revisão atual</Link>.</p>
        </div>
      </section>
      <section>
        <h2>Julho de 2026</h2>
        <div>
          <p>As reportagens contam como a ideia surgiu e ganhou espaço na região. Ambas cobrem a mesma história.</p>
          <div className="press">
            <a href="https://www.unifoa.edu.br/noticias/egresso-plataforma-apoiar-criancas-fala/">20 de julho · UniFOA ↗</a>
            <a href="https://www.correiodamanha.com.br/sul-fluminense/educacao/2026/07/303632-egresso-do-unifoa-cria-plataforma-de-auxilio-infantil.html">21 de julho · Correio da Manhã ↗</a>
          </div>
        </div>
      </section>
      <section>
        <h2>Dezembro de 2026</h2>
        <div>
          <p>A versão de teste reúne <Link href="/jogos/">11 jogos</Link>, pranchas de comunicação e ideias para brincar sem tela. Kids, Tutors, PRO e Institution conectam criança, responsáveis, profissionais e instituição conforme os vínculos de acesso.</p>
          <p>Queremos observar se a criança entende a figura sem ajuda, se escolhe brincar de novo e se consegue usar a mesma ideia em outra situação. São perguntas para o piloto.</p>
          <div className="actions">
            <Link className="button" href="/colaboradores/">Colaborar com a equipe</Link>
            <Link className="text-link" href="/ciencia/">Ver estudos e limites →</Link>
          </div>
        </div>
      </section>
    </div>
  </article>
}
