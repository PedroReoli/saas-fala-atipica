import { metadata as describe } from '@/publication'
import { Unavailable } from '@/Secondary'

const title = 'Linha do tempo indisponível'
const description = 'A cronologia da versão acadêmica saiu do ar. Consulte a descrição atual do projeto para conhecer as atividades.'
export const metadata = describe('/timeline/', title, description, false)

export default function HistoricalPage() {
  return <Unavailable title={title}>{description}</Unavailable>
}
