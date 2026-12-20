import { Blocks, HeartHandshake, NotebookPen, School } from 'lucide-react'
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
export default function Applications() {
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
            <a className="text-link" href="#contato">
              Tenho interesse em testar
            </a>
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
    </div>
  )
}
