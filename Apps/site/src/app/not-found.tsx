import Link from 'next/link'
import { metadata as describe } from '@/publication'
export const metadata = describe(
  '/404/',
  'Página não encontrada | FalaAtípica',
  'Volte ao início para conhecer os aplicativos do FalaAtípica.',
  false,
)
export default function Missing() {
  return (
    <section className="wrap section prose">
      <p className="eyebrow">Erro 404</p>
      <h1>Esta página não foi encontrada.</h1>
      <Link className="button" href="/">
        Voltar ao início
      </Link>
    </section>
  )
}
