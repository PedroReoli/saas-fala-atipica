import { metadata as describe } from '@/publication'
import { Unavailable } from '@/Secondary'

const title = 'Apresentação acadêmica indisponível'
const description = 'Os slides da apresentação acadêmica não estão disponíveis neste site. Veja como o projeto funciona hoje.'
export const metadata = describe('/apresentacao/', title, description, false)

export default function HistoricalPage() {
  return <Unavailable title={title}>{description}</Unavailable>
}
