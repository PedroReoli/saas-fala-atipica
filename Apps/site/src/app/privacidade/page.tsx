import { contact } from '@/contact'
import { Secondary } from '@/Secondary'
import { metadata as describe } from '@/publication'

export const metadata = describe('/privacidade/', 'Privacidade de crianças e famílias | FalaAtípica',
  'Entenda quais dados aparecem nos aplicativos, como rever os acessos e como enviar um pedido de privacidade.')

export default function Privacy() {
  return (
    <Secondary eyebrow="Privacidade · Versão em desenvolvimento" title="Quem pode ver os seus dados?">
      <p>Na brincadeira deste site, as respostas ficam na página. Nenhuma rodada da demonstração vai para os aplicativos. Os botões de contato abrem seu e-mail para que você escolha se quer enviar a mensagem.</p>
      <h2>Para conversar com a criança</h2>
      <p>Quando você joga no Kids, os adultos que cuidam de você podem ver o que você jogou e como foi a brincadeira. Se alguma coisa incomodar, você pode parar e pedir ajuda a um adulto de confiança.</p>
      <p>O avatar é um desenho que você monta. Não precisa tirar foto. Suas escolhas ficam no aparelho e não aparecem nos relatórios. Você também pode mostrar frases em Quero dizer sem guardar uma conversa.</p>
      <h2>Nos aplicativos</h2>
      <p>A conta usa nome e e-mail para identificar quem entra. O Kids registra jogos, tentativas, duração e resultados. As rodadas podem ficar no aparelho enquanto aguardam envio. Em um aparelho compartilhado, saia da conta e evite usar um perfil de navegador que outras pessoas possam abrir.</p>
      <p>Profissionais e responsáveis vinculados acompanham as atividades e os objetivos compartilhados. Uma anotação privada do profissional fica separada do plano. O profissional escolhe para quem libera cada relatório.</p>
      <p>Uma instituição precisa da autorização da família para efetivar a matrícula. O portal de patrocínio informa entregas do projeto, sem mostrar dados das crianças. A administração registra acessos e decisões para investigar problemas.</p>
      <h2>Como revisar um acesso</h2>
      <p>No Tutors, abra Vínculos para revisar a equipe. Em Minha privacidade, você pode conferir seus dados, encerrar outras sessões e pedir acesso, correção, análise de exclusão ou revisão de consentimento. Encerrar sessões não remove dados salvos offline.</p>
      <p>No PRO e no Institution, abra Sessões para encerrar outros acessos, registrar um pedido ou baixar um extrato do seu cadastro, com até dez entradas e dez protocolos recentes. Guarde o arquivo em local privado. Ele não contém prontuários.</p>
      <p>No Kids para celular, a área do responsável permite apagar o avatar salvo. No navegador, o desenho é descartado ao sair ou recarregar. A leitura em voz alta usa a voz do sistema do aparelho.</p>
      <h2>Como fazer um pedido</h2>
      <p>Você também pode escrever à equipe. Peça orientação sem incluir nomes de crianças, documentos, diagnósticos ou senhas. Antes de entregar dados, a equipe precisa confirmar a identidade e, se necessário, a representação da criança.</p>
      <p>O pedido de exclusão passa por análise das obrigações de conservação. Os prazos de guarda e as responsabilidades de cada parceiro ainda precisam ser formalizados antes do uso com dados reais.</p>
      <a className="button" href={contact('privacy')}>Falar sobre privacidade ↗</a>
    </Secondary>
  )
}
