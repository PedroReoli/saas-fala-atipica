import Link from 'next/link'
import { metadata as describe } from '@/publication'
import { Unavailable } from '@/Secondary'

const title = 'Apresentação acadêmica indisponível'
const description = 'Os slides originais do TCC não estão disponíveis. Veja a apresentação atual do projeto.'
export const metadata = describe('/apresentacao/', title, description, false)

export default function HistoricalPage() {
  return <Unavailable title={title}>{description} <Link href="/apresentacoes/projeto/">Abrir apresentação</Link></Unavailable>
}
