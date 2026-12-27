import { Blocks, HeartHandshake, NotebookPen, School } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { products } from '@/products'
import { metadata as describe } from '@/publication'
export const metadata = describe(
  '/aplicacoes/',
  'Aplicativos para crianças, famílias e equipes | FalaAtípica',
  'Veja as telas do Kids, Tutors, Pro e Instituição. Conheça os jogos, a agenda, a comunicação entre família e profissional e as autorizações de matrícula.',
)
const profiles = [
  ['Crianças', Blocks],
  ['Famílias', HeartHandshake],
  ['Profissionais', NotebookPen],
  ['Instituições', School],
] as const
const apps = {kids:'kids', tutors:'familia', pro:'pro', institution:'instituicao'}
export default function Applications() {
  const domain = process.env.FALA_APP_DOMAIN
  const enabled = domain && /^(localhost|[a-z0-9-]+(?:[.][a-z0-9-]+)+)$/.test(domain)
  return (
    <div className="wrap section apps">
      <p className="eyebrow">Versão em desenvolvimento</p>
      <h1>
        <span className="wide-title">Conheça os aplicativos</span>
        <span className="short-title">Para quem é o app?</span>
      </h1>
      <p className="lead">
        <span className="wide-title">
          Veja as telas da versão de teste, com dados fictícios. Selecione uma imagem para ampliá-la.
        </span>
        <span className="short-title">
          Escolha um perfil para ver o que dá para fazer. Os exemplos usam dados fictícios.
        </span>
      </p>
      <nav className="anchors" aria-label="Aplicativos">
        {products.map((p, i) => {
          const [label, Icon] = profiles[i]
          return (
            <a key={p.id} href={'#' + p.id}>
              <span className="wide-title">{p.name}</span>
              <span className="profile-name">
                <Icon size={21} aria-hidden="true" />
                {label}
              </span>
            </a>
          )
        })}
      </nav>
      {products.map((p) => (
        <section key={p.id} id={p.id} className="split product">
          <div>
            <p className="eyebrow">{p.audience}</p>
            <h2>{p.name}</h2>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
            <Link className="text-link" href={'/apresentacoes/' + ({ kids: 'projeto', tutors: 'familias', pro: 'psicologos', institution: 'instituicoes' })[p.id] + '/'}>
              Ver apresentação em slides
            </Link>
            <Link className="text-link" href={p.id === 'institution' ? '/parcerias/' : '/profissionais/'}>
              {p.id === 'institution' ? 'Propor um piloto' : p.id === 'pro' ? 'Solicitar licença PRO' : 'Como receber um convite'}
            </Link>
            {enabled && <p><a className="button" href={'https://' + apps[p.id] + '.' + domain}>Entrar no {p.name}</a></p>}
            {p.id === 'kids' && <p><a className="text-link" href="/images/demo/avatar.png">Ver o editor de avatar</a></p>}
          </div>
          <a
            href={'/images/demo/' + p.id + '.png'}
            className="enlarge"
            aria-label={'Ampliar a tela de ' + p.name}
          >
            <Image
              src={'/images/demo/' + p.id + '.png'}
              alt={p.alt}
              width={p.width}
              height={p.height}
              className={p.width < 500 ? 'phone' : 'webshot'}
            />
          </a>
        </section>
      ))}
      <section className="connection">
        <h2>Quem cuida dos acessos?</h2>
        <p>A administração analisa os pedidos de licença, acompanha o piloto e verifica alertas operacionais, como a data do último sinal de backup. A API confere permissões ao receber uma ação. Se a conexão cair, o Kids guarda as rodadas no aparelho para sincronizar depois.</p>
      </section>
      <section className="connection">
        <h2>Como os aplicativos conversam?</h2>
        <p>A API recebe as rodadas do Kids, verifica quem está vinculado à criança e entrega as informações permitidas a cada aplicativo. O Institution organiza turmas sem acesso às anotações privadas do PRO.</p>
      </section>
    </div>
  )
}
