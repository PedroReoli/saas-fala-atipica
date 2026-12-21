import { metadata as describe } from '@/publication'
import { Unavailable } from '@/Secondary'

const title = 'Pesquisa de usabilidade indisponível'
const description = 'O questionário de usabilidade não está recebendo respostas. Para tirar dúvidas sobre a pesquisa, use o contato abaixo.'
export const metadata = describe('/usabilidade/', title, description, false)

export default function HistoricalPage() {
  return <Unavailable title={title}>{description}</Unavailable>
}
