import Image from 'next/image'
import { products } from '@/products'
import { metadata as describe } from '@/publication'
export const metadata = describe(
  '/aplicacoes/',
  'Aplicativos para crianças, famílias e equipes | FalaAtípica',
  'Veja as telas do Kids, Tutors, Pro e Instituição. Conheça os jogos, a agenda, a comunicação entre família e profissional e as autorizações de matrícula.',
)
export default function Applications() {
  return (
    <div className="wrap section apps">
      <p className="eyebrow">Versão em desenvolvimento</p>
      <h1>Conheça os aplicativos</h1>
      <p className="lead">
        Veja as telas da versão de teste, com dados fictícios. Selecione uma imagem para ampliá-la.
      </p>
      <nav className="anchors" aria-label="Aplicativos">
        {products.map((p) => (
          <a key={p.id} href={'#' + p.id}>
            {p.name}
          </a>
        ))}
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
