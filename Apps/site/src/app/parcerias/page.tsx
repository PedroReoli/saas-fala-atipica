import { metadata as describe } from '@/publication'
import Link from 'next/link'
import { contact } from '@/contact'
import { Secondary } from '@/Secondary'

export const metadata = describe(
  '/parcerias/',
  'Parcerias e interesse em piloto',
  'Saiba como propor um teste do FalaAtípica para sua escola ou clínica sem compartilhar dados de crianças.',
)

export default function Partnerships() {
  return (
    <Secondary eyebrow="Parcerias" title="Que tarefa sua equipe gostaria de testar?">
      <p>
        Se você trabalha em uma escola ou clínica, pode propor um piloto do FalaAtípica.
        O primeiro passo é escolher uma pergunta que sua equipe quer responder.
      </p>
      <h2>Um exemplo para começar</h2>
      <p>
        Uma família consegue encontrar a orientação enviada depois da sessão? Para testar essa tarefa,
        a equipe poderia usar perfis fictícios e observar em que etapa surgem dúvidas.
      </p>
      <h2>O que incluir no primeiro e-mail</h2>
      <p>
        Conte em que tipo de instituição você trabalha, qual é sua função e que tarefa gostaria de testar.
        Deixe de fora nomes, fotos, laudos e outros dados das crianças e de suas famílias.
      </p>
      <p>A mensagem serve para iniciar uma conversa. Um piloto depende de acordo prévio e não há contratação pelo site.</p>
      <a className="button" href={contact('pilot')}>Propor piloto ↗</a>
      <Link className="text-link" href="/patrocinio/">Prefiro patrocinar o projeto →</Link>
    </Secondary>
  )
}
