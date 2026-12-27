# Inventário técnico para avaliação de impacto

[Documentação](../README.md) / [Privacidade e segurança](README.md)

Rascunho local de 21/12/2026 para revisão do controlador. Este documento não constitui aprovação jurídica, certificação LGPD ou autorização para tratar dados reais. A equipe precisa identificar controlador, operadores, responsáveis, finalidades, fundamento por operação, prazos, destinatários e canal de atendimento antes do piloto.

| Tratamento e finalidade | Acesso e mitigação implementada | Risco residual e decisão pendente |
| --- | --- | --- |
| Conta, vínculo, licença e representação da criança | Licença concedida ao profissional, convites e revogação por vínculo. [Sessões](../admin/dispositivos.md) e MFA da equipe | Confirmar identidade e poderes de representação, inclusive em conflitos entre responsáveis. |
| Rodadas, avatar e fila local para continuidade | [Kids](../product/universo.md) e [proteção do dispositivo](../product/avatar.md) | Dispositivo compartilhado, perfil de navegador e cópias locais. Ensaiar perda, troca de conta e descarte. |
| Metas, atividades, observações e conversas | [Oficina](../product/studio.md), observação restrita ao autor e [autorização por dupla](../product/conversas.md) | Texto livre pode identificar terceiros. Definir guarda por categoria e revisar compartilhamento e impressões. |
| Rotina e acolhimento da família | [Diário privado](../product/familia.md) separado das mensagens. Compartilhamento individual de um passo da rotina | A revogação impede consultas futuras. Confirmar compreensão da família e processo para cópias já lidas. |
| Recursos e contratos | [Permissões institucionais](../product/recursos.md) e [operação comercial](../admin/comercial.md) separadas | Restringir exportações, revisar acessos e evitar informação clínica em campos comerciais. |
| Auditoria, incidentes e continuidade | Identificadores de correlação, [retenção manual](../admin/central.md), [cópias](../operations/backup.md) e restrições de acesso | O arquivo SQLite é legível por operadores com acesso ao volume. Proteger host, chaves e cópias. Definir descarte e reconciliação após restauração. |

## Atendimento e incidentes

1. Verificar identidade e representação por procedimento autorizado. Registrar o pedido com o mínimo de dados e levantar os vínculos afetados. Separar dados de terceiros antes de entregar uma resposta.
2. Decidir o alcance da correção, retenção ou remoção e registrar justificativa e responsável. A pseudonimização de adulto bloqueado substitui nome, e-mail e credencial sob condições restritas. Exige pedido de remoção respondido e análise de vínculos e pendências. Preserva identificadores e histórico. Não apaga a criança nem garante anonimização.
3. Em incidente, restringir acesso, registrar horário, categoria e correlação, preservar evidências protegidas e apurar pessoas e dados afetados. Encaminhar ao responsável designado a avaliação de comunicações e prazos. Evitar transcrever relatos, senhas ou tokens no registro operacional.
4. Ensaiar com dados sintéticos uma revogação durante conversa, perda de dispositivo e retorno de uma cópia anterior ao pedido. Antes de reabrir o acesso, conferir permissões, exclusões e solicitações posteriores à cópia. Documentar resultado, risco residual e decisão humana.

## Novos registros das revisões 037 a 040

- **Kids** guarda medalhas e molduras no aparelho ou na sessão web. O responsável pode limpar esse álbum. O limite de dificuldade é compartilhado pela equipe autorizada. Verificar o comportamento após perda do aparelho e troca de vínculo.
- **PRO** registra atas, encaminhamentos, propostas e planos no canal autorizado da dupla. As categorias seguem as mensagens no expurgo. Conferir destinatários antes de compartilhar e revisar o alcance dos registros com o responsável pelo atendimento.
- **Tutors** mantém registros particulares por autor e criança. A exclusão limpa texto, dia e hora na base ativa, preservando as chaves de repetição. A retirada do vínculo restringe a leitura. Na análise de pedidos, considerar também os registros do calendário e cópias anteriores.
- **Institution** registra totais operacionais por unidade e mês. Título e rodapé são campos livres que podem aparecer em impressões. Orientar os gestores a omitir dados pessoais e revisar o destino das cópias impressas.
- **Admin** registra revisões com o identificador do administrador, além da confirmação de leitura por conta e aviso. Os avisos são gerais por perfil. Expiração e encerramento retiram o aviso de circulação. Definir retenção dos recibos, dos históricos de operação e das cópias antes do piloto. A pseudonimização da conta adulta não apaga esses históricos.

## Participação no piloto · revisão 041

A participação é voluntária e limitada a contas adultas existentes. O servidor conserva vínculo com a conta, categoria, nota, horário, chave de repetição e situação da avaliação. O formulário não recebe texto livre, captura, gravação ou prontuário. A retirada ou suspensão interrompe novos envios e preserva o histórico. Definir retenção antes de uso real. Uma restauração suspende a participação ativa e convites pendentes. O guia inicial guarda apenas uma preferência de conclusão local por aplicativo, compartilhada entre contas do aparelho. No Admin a escolha vale apenas na sessão.

## Personalização, impressões e apresentações

- As frases, histórias e associações de desenhos do [Kids](../product/universo.md) permanecem em memória durante a sessão. Não escrever nomes completos ou dados de saúde. A leitura em voz alta pode ser ouvida por outras pessoas e depende do mecanismo de voz configurado no aparelho.
- As [fichas de brincadeira](../product/acompanhamento.md) usam o catálogo estático. Os cartões personalizados do PRO incluem as frases digitadas e os símbolos escolhidos. Não inserir nomes ou dados clínicos. A devolutiva individual segue as permissões do relatório. Confirmar destinatário, revisar o texto e proteger cópias impressas ou salvas. Os cabeçalhos do navegador podem incluir a URL.
- Os [slides do site](../product/apresentacoes.md) contêm prévias com perfis fictícios. A posição integra o fragmento da URL. Não há solicitação de dados da família para abrir o material. Ao seguir uma referência, aplicam-se as condições do site de destino.
