import { metadata as describe } from '@/publication'
import { Unavailable } from '@/Secondary'

const title = 'Doações indisponíveis'
const description = 'O FalaAtípica não recebe doações por este site. Para conversar sobre um possível piloto, use o contato abaixo.'
export const metadata = describe('/doacao/', title, description, false)

export default function HistoricalPage() {
  return <Unavailable title={title}>{description}</Unavailable>
}
