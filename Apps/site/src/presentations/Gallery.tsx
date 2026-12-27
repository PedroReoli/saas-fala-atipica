import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight } from 'lucide-react'
import { audiences, ids } from './catalog'

export function Gallery() {
  return <section className="pitch-gallery wrap" id="apresentacoes">
    <p className="eyebrow">Apresentações · 7 slides por percurso</p>
    <h2>Por onde você quer começar?</h2>
    <div className="pitch-gallery-links">
      {ids.map(id => {
        const item = audiences[id]
        return <Link prefetch={false} href={'/apresentacoes/' + id + '/'} key={id} className={'pitch ' + item.tone}>
          <Image src={'/images/slides/' + item.icon + '.png'} width={66} height={66} alt="" />
          <ArrowUpRight aria-hidden="true" />
          <span>{item.name}</span><strong>{item.title}</strong>
        </Link>
      })}
    </div>
  </section>
}
