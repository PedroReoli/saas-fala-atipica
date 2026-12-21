import Link from 'next/link'
import type { ReactNode } from 'react'

export function Secondary({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="wrap section">
      <article className="prose">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children}
      </article>
    </div>
  )
}

export function Unavailable({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Secondary eyebrow="Página histórica" title={title}>
      <p>{children}</p>
      <p>
        <Link className="text-link" href="/sobre/">Conheça o projeto atual</Link>
      </p>
      <Link className="button" href="/aplicacoes/">Ver as aplicações</Link>
    </Secondary>
  )
}
