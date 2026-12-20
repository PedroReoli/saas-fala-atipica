import { metadata as describe } from '@/publication'
import { Unavailable } from '@/Secondary'

const title = 'Análise de usabilidade indisponível'
const description = 'As respostas dos participantes e os resultados da pesquisa não estão disponíveis neste site. Para dúvidas sobre o estudo, use o contato abaixo.'
export const metadata = describe('/usabilidade/analise/', title, description, false)

export default function HistoricalPage() {
  return <Unavailable title={title}>{description}</Unavailable>
}
