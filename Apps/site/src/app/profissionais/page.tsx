import Link from 'next/link'
import { contact } from '@/contact'
import { metadata as describe } from '@/publication'

export const metadata = describe('/profissionais/', 'Licença PRO | FalaAtípica',
  'Fale com Pedro sobre uma demonstração e as condições de licença para acompanhar crianças e orientar famílias com sua equipe.')

export default function Professionals() {
  return (
    <>
      <section className="hero">
        <div className="wrap section prose">
          <p className="eyebrow">FalaAtípica PRO · Em desenvolvimento</p>
          <h1>Onde a sessão termina, <em>a conversa continua.</em></h1>
          <p>Na próxima consulta, você pode partir de uma brincadeira que a criança escolheu em casa. Consulte as rodadas, converse com os responsáveis e envie uma orientação sem expor suas anotações privadas.</p>
          <a className="button" href={contact('pro')}>Pedir demonstração ↗</a>
          <p>O e-mail para Pedro abre em seu aplicativo. Informe sua área de atuação e o que gostaria de testar. Deixe de fora dados de pacientes.</p>
        </div>
      </section>
      <section className="wrap section">
        <h2>Como funciona a licença</h2>
        <ol className="steps">
          <li><h3>Converse com Pedro</h3><p>O profissional contrata a licença. Você pode conhecer as telas e conversar sobre valores e condições antes de decidir.</p></li>
          <li><h3>Solicite no PRO</h3><p>Com a conta criada, envie o pedido pelo painel. Pedro analisa a solicitação e libera a licença pelo Admin. O site não processa pagamentos.</p></li>
          <li><h3>Convide a família</h3><p>Com a licença ativa, cadastre a criança e convide o responsável. A família entra pelo Tutors e orienta o acesso ao Kids.</p></li>
        </ol>
        <div className="actions"><Link className="text-link" href="/aplicacoes/#pro">Ver a tela do PRO →</Link></div>
      </section>
      <section className="showcase">
        <div className="wrap section prose">
          <h2>Quem pode acompanhar?</h2>
          <p>Até cinco profissionais vinculados por criança, incluindo quem começou o acompanhamento. Cada profissional precisa de licença própria. O responsável pode convidar outros profissionais e autorizar a participação de uma escola ou clínica.</p>
          <p>O Kids e o Tutors dependem de um profissional ativo. Famílias não precisam comprar uma licença. Se você é responsável, peça um convite a quem atende a criança.</p>
          <Link className="text-link" href="/parcerias/">Propor um piloto institucional →</Link>
        </div>
      </section>
    </>
  )
}
