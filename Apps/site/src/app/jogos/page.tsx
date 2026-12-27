import Link from 'next/link'
import { metadata as describe } from '@/publication'
import { games } from './catalog'
import Demo from './Demo'
import styles from './games.module.css'

export const metadata = describe('/jogos/', '11 jogos para conhecer em dupla | FalaAtípica Kids',
  'Experimente uma rodada de cada jogo, conheça as habilidades envolvidas e encontre ideias para levar a brincadeira para fora da tela.')

export default function Games() {
  return (
    <>
      <section className="hero">
        <div className={'wrap section ' + styles.intro}>
          <div>
            <p className="eyebrow">FalaAtípica Kids · Guia para adultos</p>
            <h1>Onze jeitos de <em>brincar em dupla</em></h1>
            <p>Escolha uma brincadeira, experimente a rodada e leve a ideia para a rotina. Um gesto, uma figura ou uma pausa também podem fazer parte da conversa.</p>
            <p>Estes exemplos são versões curtas, sem conta, áudio ou envio das respostas. O acesso ao Kids depende de um profissional.</p>
          </div>
          <nav className={styles.index} id="escolher" aria-label="Escolha um jogo">
            {games.map(({ id, name }, i) => <a key={id} href={'#' + id}><span>{i + 1}</span>{name}</a>)}
          </nav>
        </div>
      </section>
      <div className="wrap">
        {games.map(({ id, name, skills, goal, together, offline, limit, references, pictures, demo }, i) => (
          <article key={id} id={id} aria-labelledby={'title-' + id} className={styles.game}>
            <div className={styles.title}>
              <p className="eyebrow">{i + 1} de {games.length} · {skills}</p>
              <h2 id={'title-' + id}>{name}</h2>
              <p>{goal}</p>
            </div>
            <Demo task={demo} pictures={pictures} />
            <div className={styles.notes}>
              <p><strong>Em dupla</strong> {together}</p>
              <p><strong>Sem tela</strong> {offline}</p>
              <p><strong>Como ler a rodada</strong> {limit}</p>
              <div>Fontes sobre a proposta {references.map(ref => (
                <Link key={ref} prefetch={false} href={'/ciencia/#' + ref}>{ref}</Link>
              ))}</div>
              <a href="#escolher">Escolher outro jogo ↑</a>
            </div>
          </article>
        ))}
      </div>
      <section className="showcase">
        <div className="wrap section prose">
          <h2>O que muda fora do jogo?</h2>
          <p>Observe se a criança retoma a ideia em outra situação e conte à equipe o que chamou sua atenção. Acertos na tela não demonstram evolução da fala. As fontes orientam as propostas e não testaram estes jogos.</p>
          <Link className="text-link" href="/ciencia/">Conhecer os estudos e seus limites →</Link>
          <Link className="text-link" href="/profissionais/">Entender o acesso por convite →</Link>
        </div>
      </section>
    </>
  )
}
