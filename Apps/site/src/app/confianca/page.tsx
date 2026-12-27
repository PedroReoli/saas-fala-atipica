import Link from 'next/link'
import { contact } from '@/contact'
import { metadata as describe } from '@/publication'
import { Secondary } from '@/Secondary'
import styles from './trust.module.css'

export const metadata = describe('/confianca/', 'Confiança e acesso da família | FalaAtípica',
  'Veja quem pode acompanhar a criança, como trocar de profissional e como encaminhar um pedido de privacidade no Tutors.')

export default function Trust() {
  return (
    <Secondary eyebrow="Confiança · Guia da família" title="Quem acompanha a criança?">
      <p>
        O profissional solicita a licença no PRO. Depois da aprovação de Pedro, ele cadastra a
        criança e convida a família. O responsável entra pelo Tutors e acompanha o uso do Kids.
        A família não precisa comprar uma licença.
      </p>
      <p className={styles.notice}>
        <strong>Estamos em fase de testes.</strong> Use apenas perfis fictícios.
        Os prazos de guarda dos dados e as responsabilidades de cada instituição ainda precisam
        ser definidos antes do uso com famílias reais.
      </p>

      <h2>O que cada pessoa pode ver?</h2>
      <dl className={styles.permissions}>
        <div>
          <dt>Família e equipe</dt>
          <dd>Responsáveis e profissionais vinculados podem acompanhar as rodadas enviadas pelo Kids e os objetivos compartilhados. Até cinco profissionais podem participar, cada um com sua licença.</dd>
        </div>
        <div>
          <dt>Autor do diário</dt>
          <dd>Em casa → Diário privado só aparece para o responsável que escreveu, enquanto houver vínculo. Já o texto enviado em Mensagens chega ao profissional escolhido.</dd>
        </div>
        <div>
          <dt>Profissional</dt>
          <dd>As anotações privadas ficam separadas do plano compartilhado. Quem prepara o relatório escolhe para quem liberá-lo.</dd>
        </div>
        <div>
          <dt>Escola ou clínica</dt>
          <dd>A matrícula depende de autorização da família. A instituição não recebe acesso automático às anotações privadas do profissional.</dd>
        </div>
      </dl>

      <h2>Como trocar de profissional?</h2>
      <p>
        No Tutors, confira a equipe em <strong>Vínculos</strong>. Se uma licença vencer,
        a vaga continua ocupada. Mesmo com o acompanhamento interrompido, o responsável
        vinculado pode usar <strong>Trocar criança → Trocar ou recuperar profissional</strong>.
      </p>
      <p>
        Confirme o e-mail de quem vai entrar e entregue o código em particular.
        Ele vale por 24 horas. A troca só acontece quando o novo profissional licenciado
        aceita o convite no PRO. Até lá, um responsável vinculado pode cancelar o pedido.
      </p>
      <p>
        Se ninguém da família tiver acesso, peça orientação à equipe para confirmar a
        identidade e o vínculo com a criança. Evite criar um segundo cadastro.
      </p>

      <h2>Como pedir a exclusão dos dados?</h2>
      <p>
        No Tutors, abra <strong>Minha privacidade → Análise de exclusão</strong>,
        confirme o pedido e acompanhe o protocolo em <strong>Consultar pedidos</strong>.
        Essa solicitação trata da sua conta. Para pedidos sobre uma criança, a equipe
        precisa verificar quem pode representá-la.
      </p>
      <p>
        O pedido passa por análise antes de qualquer exclusão. Encerrar sessões não apaga
        rodadas que aguardam envio no aparelho. Remover um registro também não elimina
        automaticamente cópias de segurança anteriores. A recuperação de uma rodada que
        ficou só no aparelho depende de ainda haver uma cópia local.
      </p>
      <p>
        Para pedir ajuda, abra o rascunho abaixo. Deixe de fora nomes de crianças, fotos,
        laudos, senhas e códigos de convite. Você decide se envia a mensagem.
      </p>
      <a className="button" href={contact('privacy')}>Pedir ajuda por e-mail ↗</a>
      <Link className="text-link" href="/privacidade/">Ler o aviso de privacidade →</Link>
      <Link className="text-link" href="/profissionais/">Entender a licença PRO →</Link>
    </Secondary>
  )
}
