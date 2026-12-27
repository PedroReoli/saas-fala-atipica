import Image from 'next/image'
import Link from 'next/link'
import { metadata as describe } from '@/publication'

export const metadata = describe(
  '/sobre/',
  'Pedro Lucas e a história do FalaAtípica | Do TCC ao projeto',
  'Da experiência em família ao TCC de Sistemas de Informação no UniFOA. Conheça a trajetória de Pedro Lucas e leia as reportagens sobre o FalaAtípica.',
)

export default function About() {
  return (
    <article>
      <div className="hero">
        <div className="wrap section split story">
          <div>
            <p className="eyebrow">O projeto · Pedro Lucas</p>
            <h1>Uma pergunta que nasceu <em>em casa.</em></h1>
            <p className="lead">Como ajudar uma criança a contar o que quer quando as palavras ainda estão chegando?</p>
          </div>
          <figure>
            <Image src="/images/pedro-falaatipica.png" width={1024} height={512} priority
              alt="Pedro Lucas diante da projeção do FalaAtípica, com o símbolo do cérebro colorido." />
            <figcaption>Pedro Lucas Reis de Oliveira Sousa, criador do FalaAtípica.</figcaption>
          </figure>
        </div>
      </div>
      <div className="wrap section prose">
        <h2>Uma prima, uma dúvida e o começo da pesquisa</h2>
        <p>Ao acompanhar uma prima com atraso de fala, Pedro Lucas começou a pesquisar como as crianças desenvolvem a comunicação. Como estudante de Sistemas de Informação no Centro Universitário de Volta Redonda (UniFOA), ele tinha uma pergunta prática. O que um jogo poderia fazer pela conversa entre uma criança e sua família?</p>
        <h2>O TCC no UniFOA</h2>
        <p>Pedro levou a pergunta para o Trabalho de Conclusão de Curso (TCC). Pesquisou a literatura e conversou com profissionais para entender o que cada pessoa precisava observar antes, durante e depois de uma brincadeira.</p>
        <p>A professora Lú Jasmin ajudou a pensar a acessibilidade e a organização das telas. Com o professor Venício, Pedro trabalhou na documentação dos fluxos e das decisões do projeto.</p>
        <Link className="text-link" href="/pesquisa/">Ler o artigo e conhecer o método →</Link>
        <h2>Depois da apresentação</h2>
        <p>O trabalho continuou. Jogos como Adivinha, Igual ou Diferente, Cena Certa e Palavras ganharam um lugar em uma rotina maior. Se uma criança gosta de formar palavras com figuras, como a família pode contar isso na próxima sessão? Como levar uma sugestão do profissional de volta para casa?</p>
        <p>Hoje, o projeto em desenvolvimento reúne o Kids, o Tutors, o PRO e o Institution. A API conecta os quatro aplicativos e verifica os vínculos de acesso. A próxima etapa envolve testar essa rotina com profissionais e instituições parceiras.</p>
        <Link className="text-link" href="/aplicacoes/">Explorar os quatro aplicativos →</Link>
        <h2 id="imprensa">O FalaAtípica na imprensa</h2>
        <div className="press">
          <a href="https://www.unifoa.edu.br/noticias/egresso-plataforma-apoiar-criancas-fala/">
            <span>UniFOA · 20 de julho de 2026</span>
            Egresso do UniFOA cria plataforma para apoiar crianças com atraso de fala ↗
          </a>
          <a href="https://www.correiodamanha.com.br/sul-fluminense/educacao/2026/07/303632-egresso-do-unifoa-cria-plataforma-de-auxilio-infantil.html">
            <span>Correio da Manhã · 21 de julho de 2026</span>
            Egresso do UniFOA cria plataforma de auxílio infantil ↗
          </a>
        </div>
        <Link className="button" href="/patrocinio/">Quero apoiar o projeto</Link>
      </div>
    </article>
  )
}
