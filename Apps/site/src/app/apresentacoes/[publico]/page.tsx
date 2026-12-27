import { notFound } from 'next/navigation'
import { audiences, ids } from '@/presentations/catalog'
import { decks } from '@/presentations/content'
import { Deck } from '@/presentations/Deck'
import { metadata as describe } from '@/publication'

type Props = { params: Promise<{ publico: string }> }
export const dynamicParams = false
export function generateStaticParams() {
  return ids.map(publico => ({ publico }))
}
async function audience({ params }: Props) {
  const { publico } = await params
  return ids.find(id => id === publico) ?? notFound()
}
export async function generateMetadata(props: Props) {
  const id = await audience(props)
  return describe('/apresentacoes/' + id + '/', audiences[id].title + ' | FalaAtípica', decks[id].slides[0][2])
}
export default async function Presentation(props: Props) {
  const id = await audience(props)
  return <Deck key={id} id={id} />
}
