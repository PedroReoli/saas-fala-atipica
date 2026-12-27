import { Gallery } from '@/presentations/Gallery'
import { MobileIntro } from '@/Mobile'
import Image from 'next/image'
import Link from 'next/link'
import { metadata as describe } from '@/publication'
import { products } from '@/products'

export const metadata = describe(
  '/',
  'FalaAtípica | Jogos de linguagem e acompanhamento familiar',
  'Conheça os jogos de linguagem do FalaAtípica e veja como famílias e profissionais acompanham atividades, atendimentos e orientações.',
)
const questions = [
  [
    'Como consigo acesso?',
    'O profissional solicita a licença PRO e aguarda a aprovação de Pedro. A família recebe um convite do profissional. Baixar o aplicativo por conta própria não libera o acesso.',
  ],
  [
    'É preciso saber ler para jogar?',
    'Algumas brincadeiras, como Igual ou Diferente, usam figuras e instruções por voz. Outras envolvem palavras escritas. Um adulto pode escolher a dificuldade e ajudar a criança a começar.',
  ],
  [
    'O que acontece se a internet cair?',
    'Com a sessão aberta, o Kids guarda no aparelho as rodadas concluídas. Ao voltar a ter conexão, entre na mesma conta para sincronizar. A família só vê o que chegou ao servidor.',
  ],
  [
    'Como interpretar o resultado de um jogo?',
    'O registro descreve o que aconteceu naquela rodada. A pontuação não é um diagnóstico. Converse com o profissional que acompanha a criança sobre as atividades adequadas para ela.',
  ],
  [
    'Uma escola pode ver as notas do atendimento?',
    'A conta institucional organiza equipes e turmas, sem acesso às anotações individuais. Os relatórios coletivos ainda passam por avaliação de privacidade.',
  ],
]
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="intro">
            <p className="eyebrow">Para profissionais · Em desenvolvimento</p>
            <h1>
              <span className="wide-title">
                Leve a brincadeira da sessão <em>para casa.</em>
              </span>
              <span className="short-title">
                Vamos brincar
                <br /> com as <em>palavras?</em>
              </span>
            </h1>
            <MobileIntro />
            <p className="lead">
              Acompanhe os jogos de linguagem que a criança escolheu, converse com a família e envie uma orientação para a semana pelo FalaAtípica PRO.
            </p>
            <div className="actions">
              <a className="button" href="/profissionais/">
                Solicitar licença PRO <span aria-hidden="true">→</span>
              </a>
              <a className="text-link" href="#demonstracao">
                Ver como funciona
              </a>
            </div>
          </div>
          <figure className="pair">
            {products.slice(0, 2).map((p) => (
              <Image
                key={p.id}
                className={p.id}
                src={'/images/demo/' + p.id + '.png'}
                alt={p.alt}
                width={p.width}
                height={p.height}
                priority
              />
            ))}
            <figcaption>Telas de demonstração com dados fictícios</figcaption>
          </figure>
        </div>
      </section>
      <Gallery />
      <section className="wrap section split research-start">
        <div>
          <p className="eyebrow">Por dentro do FalaAtípica</p>
          <h2>O que cabe em uma brincadeira?</h2>
          <p>Experimente uma rodada, veja como participar em casa e descubra por que um acerto na tela conta só uma parte da história.</p>
        </div>
        <div className="press">
          <Link href="/jogos/">Experimentar os 11 jogos →</Link>
          <Link href="/ciencia/">Entender as evidências →</Link>
          <Link href="/pesquisa/">Do TCC à versão atual →</Link>
          <Link href="/confianca/">Quem pode ver os dados? →</Link>
          <Link href="/colaboradores/">Contribuir com a pesquisa →</Link>
        </div>
      </section>
      <section id="demonstracao" className="section wrap">
        <p className="eyebrow">Uma rodada de Palavras</p>
        <h2>Da tela do jogo à conversa em casa</h2>
        <ol className="steps">
          <li>
            <h3>Juntar as sílabas</h3>
            <p>
              Na tela do Kids, a criança vê uma figura, escolhe as sílabas e confere a palavra. Ela pode
              tentar de novo, sem corrida contra o relógio.
            </p>
          </li>
          <li>
            <h3>Conferir a rodada</h3>
            <p>
              No Tutors, o responsável vê que a criança jogou Palavras. O histórico mostra quando ela jogou e
              quais outras atividades escolheu.
            </p>
          </li>
          <li>
            <h3>Continuar juntos</h3>
            <p>
              Depois do atendimento, o profissional pode sugerir uma leitura em família. O responsável recebe
              a orientação e pode responder com uma pergunta.
            </p>
          </li>
        </ol>
      </section>
      <section className="wrap team">
        <div>
          <h2>Uma criança, até cinco profissionais</h2>
          <p>O profissional solicita a licença e convida a família. O responsável pode reunir outros profissionais e autorizar a participação de uma escola ou clínica.</p>
        </div>
        <Link className="button" href="/profissionais/">Como pedir acesso →</Link>
      </section>
      <section className="showcase section" id="perfis">
        <div className="wrap split">
          <div>
            <p className="eyebrow">Quatro aplicativos</p>
            <h2>O que cada pessoa pode fazer?</h2>
            <div className="audiences">
              {products.map((p) => (
                <Link key={p.id} href={'/aplicacoes/#' + p.id}>
                  <span>
                    <strong>{p.audience}</strong>
                    {p.title}
                  </span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </div>
          <figure>
            <Image
              className="webshot"
              src="/images/demo/pro.png"
              alt={products[2].alt}
              width={1366}
              height={900}
            />
            <figcaption>Pro · Agenda e pacientes de demonstração</figcaption>
          </figure>
        </div>
      </section>
      <section className="section wrap split story">
        <Image src="/images/pedro-falaatipica.png" alt="Pedro Lucas apresenta o FalaAtípica." width={1024} height={512} />
        <div>
          <p className="eyebrow">Do TCC à imprensa</p>
          <h2>Uma ideia que começou na família de Pedro</h2>
          <p className="lead">Conheça a história do projeto de Sistemas de Informação que ganhou espaço no UniFOA e no Correio da Manhã.</p>
          <div className="actions">
            <Link className="text-link" href="/sobre/">Ler a história →</Link>
            <Link className="text-link" href="/patrocinio/">Quero patrocinar →</Link>
          </div>
        </div>
      </section>
      <section className="section wrap split info">
        <div id="privacidade">
          <p className="eyebrow">Privacidade</p>
          <h2>Quem vê o quê?</h2>
          <p>
            Um responsável acompanha os perfis vinculados à sua conta. O profissional escolhe quem pode ler
            cada resumo e pode retirar o acesso depois.
          </p>
          <p>
            As anotações privadas do atendimento ficam separadas. A instituição precisa de autorização da
            família para matricular a criança em uma turma.
          </p>
          <Link className="text-link" href="/aplicacoes/">
            Ver as telas de cada aplicativo <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div id="duvidas">
          <h2>Dúvidas frequentes</h2>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
