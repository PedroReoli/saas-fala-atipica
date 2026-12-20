import Link from 'next/link'
import { metadata as describe } from '@/publication'
import { Secondary } from '@/Secondary'

export const metadata = describe(
  '/sobre/',
  'Sobre o FalaAtípica',
  'Conheça a proposta do FalaAtípica e veja como a família e o profissional podem acompanhar uma atividade da criança.',
)

export default function About() {
  return (
    <Secondary eyebrow="Sobre o projeto" title="O que acontece depois do jogo?">
      <p>
        O FalaAtípica nasceu como um projeto acadêmico para apoiar a comunicação infantil.
        A ideia é aproximar o que a criança pratica nas brincadeiras das conversas entre a família e o profissional.
      </p>
      <h2>Um exemplo de atividade</h2>
      <p>
        Em Monte a Frase, a criança organiza palavras para descrever uma cena. Depois que o aplicativo sincroniza
        a partida, o responsável pode consultar o resultado e contar ao profissional o que chamou a atenção.
      </p>
      <p>
        Os acertos e as tentativas descrevem aquela partida. Só um profissional pode avaliar o que essas
        observações significam para a criança.
      </p>
      <h2>Quem vê as anotações?</h2>
      <p>
        A nota do atendimento fica com o profissional. Para compartilhar uma orientação com a família, ele
        escolhe o responsável e envia um resumo separado.
      </p>
      <p>O projeto está em desenvolvimento. As telas de demonstração usam dados fictícios.</p>
      <Link className="button" href="/aplicacoes/">Ver as aplicações</Link>
    </Secondary>
  )
}
