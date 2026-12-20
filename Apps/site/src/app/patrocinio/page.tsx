import Link from 'next/link'
import { Secondary } from '@/Secondary'
import { contact } from '@/contact'
import { metadata as describe } from '@/publication'

export const metadata = describe('/patrocinio/', 'Patrocínio | FalaAtípica',
  'Converse com Pedro Lucas sobre apoio à acessibilidade dos jogos, à pesquisa de uso e a pilotos em escolas e clínicas.')

export default function Sponsorship() {
  return (
    <Secondary eyebrow="Patrocínio" title="Ajude a levar os jogos a mais famílias">
      <p>Uma instrução por voz, uma figura que faz sentido para a criança e uma orientação simples para quem está em casa. Cada detalhe precisa ser testado com cuidado.</p>
      <h2>O que sua organização pode apoiar?</h2>
      <ul className="support">
        <li><strong>Acessibilidade dos jogos</strong>Produção de ilustrações, áudio e alternativas de interação.</li>
        <li><strong>Pesquisa de uso</strong>Revisão de atividades com profissionais e testes de compreensão das instruções.</li>
        <li><strong>Pilotos institucionais</strong>Preparação de materiais e formação de equipes em escolas e clínicas.</li>
      </ul>
      <h2>Como acompanhar o apoio?</h2>
      <p>No Institution, abra o Portal do patrocinador com a conta de gestão combinada com a equipe. Cada boletim reúne os materiais entregues e as oficinas realizadas no trimestre para o projeto apoiado.</p>
      <h2>Vamos desenhar uma proposta?</h2>
      <p>Conte a Pedro por e-mail qual organização você representa e que tipo de apoio tem em mente. Objetivos, prazo e prestação de contas serão combinados antes de qualquer parceria.</p>
      <p>O patrocínio não dá acesso a dados das crianças. O site não recebe pagamentos. Evite incluir informações de saúde na mensagem.</p>
      <a className="button" href={contact('sponsor')}>Propor patrocínio ↗</a>
      <Link className="text-link" href="/sobre/#imprensa">Ler as matérias sobre o projeto →</Link>
    </Secondary>
  )
}
