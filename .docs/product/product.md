# Produto e jornadas

[Documentação](../README.md) / [Produto e jornadas](README.md)

<details>
<summary>Nesta página</summary>

- [Direção da próxima versão](#direção-da-próxima-versão)
- [Quatro experiências](#quatro-experiências)
- [Plano e continuidade](#plano-e-continuidade)
- [Limites observados na demonstração inicial](#limites-observados-na-demonstração-inicial)
- [Fluxos propostos para aceite](#fluxos-propostos-para-aceite)
- [Decisões ainda abertas](#decisões-ainda-abertas)
- [Acompanhamento familiar v1](#acompanhamento-familiar-v1)
- [Atendimento profissional v1](#atendimento-profissional-v1)

</details>

O [site no celular](../../Apps/site/README.md) apresenta uma amostra local do jogo com três palavras e escolha de perfil. As partidas da demonstração não entram no histórico familiar.

Veja os [onze jogos, as melhorias para famílias e instituições, os cinco modelos de relatório e a administração](../admin/expansao.md). O Admin é uma área de operação separada das quatro experiências do produto.

[Abrir índice](../README.md) · [Padrões de interface](design.md) · [Modelo de acesso](../privacy/data.md)

## Direção da próxima versão

Uma criança pratica uma atividade. O responsável consegue entender o que aconteceu e escolher a próxima ação. O profissional acompanha o histórico e compartilha apenas o que autorizou. A instituição organiza grupos e consulta indicadores coletivos.

A reformulação preserva a proposta e as cores. Cada fluxo pode ganhar nova navegação, texto e composição. Um resultado em um jogo descreve aquela atividade. Qualquer interpretação clínica exige revisão profissional.

## Quatro experiências

| Pessoa e tarefa | Evidência atual | Resultado desejado |
| --- | --- | --- |
| Criança quer brincar | [Onze jogos](../../Apps/Kids/src/screens/DashboardScreen.tsx) | Escolher por imagem, ouvir uma instrução opcional, tentar, receber incentivo e retornar |
| Responsável consulta o dia | [Progresso](../../Apps/Tutors/src/family/Activity.tsx) e [agenda](../../Apps/Tutors/src/family/Family.tsx) | Ver a criança ativa, última atividade, próxima sessão e uma orientação autorizada |
| Profissional registra atendimento | [Atendimento](../../Apps/Pro/src/clinical/Patient.tsx) | Encontrar paciente, registrar sessão, reabrir o registro e compartilhar resumo |
| Coordenação acompanha uma turma | [Instituição](../../Apps/Institution/README.md) | Organizar grupos e comparar períodos sem abrir prontuários privados |

A [jornada integrada da S12](../release/release.md) verifica a passagem de uma rodada do Kids ao Tutors e ao Pro e o envio de uma mensagem da família. A consulta coletiva institucional permanece suprimida por padrão.

## Plano e continuidade

O PRO edita [até cinco objetivos](objetivos.md) por criança e por autor. Objetivos ativos ou concluídos vão para a equipe habilitada e para Orientações no Tutors. Pausar restringe a leitura ao autor. A revogação do vínculo pausa todos os objetivos do autor. O Kids destaca só os jogos de objetivos ativos e continua oferecendo as demais escolhas. Som, ritmo de voz, dificuldade e menu tranquilo são configurados no próprio aparelho.

Em Trocar ou recuperar profissional no Tutors, um responsável ainda vinculado pode substituir um profissional, inclusive se nenhuma licença estiver ativa. O novo profissional precisa aceitar o código. Consulte as [regras de continuidade](../privacy/data.md) e os [limites do tratamento](../admin/expansao.md).

## Limites observados na demonstração inicial

Na [S01](../../.SPRINTS/01-baseline.md), Igual ou Diferente exibiu dez respostas e tentou enviar nove. Sem API e após recarregar, a partida não reapareceu. Tutors mostrou percentuais mesmo com a consulta bloqueada. O Pro confirmou a gravação de uma nota que desapareceu ao reabrir. A [consulta direta à API](../api/api.md) verificou dados sintéticos persistidos por HTTP. Nenhum desses resultados comprova a jornada integrada entre as telas.

## Fluxos propostos para aceite

### 1. Vínculo

O profissional é o contratante. Ele inicia a conversa por e-mail no site ou no PRO. O Admin cria as contas, o profissional solicita a licença pelo painel e o Admin decide a vigência. A negociação é manual. O status da licença não comprova pagamento.

1. O profissional licenciado cria o perfil e gera um convite pessoal para a conta de um responsável. O responsável entra no Tutors e aceita o código.
2. No Tutors, o responsável gera um convite para a conta infantil. Um adulto informa o código no primeiro acesso ao Kids. A API verifica um vínculo de responsável e pelo menos um profissional com licença ativa.
3. O responsável pode adicionar outros profissionais licenciados até o total de cinco, incluindo o primeiro. Cada um vê as próprias notas e escolhe o que compartilhar com a família. A família autoriza [conversas entre duplas](conversas.md) separadamente. A instituição pode participar com autorização própria, sem ocupar vaga profissional.
4. Os códigos individuais duram 24 horas e só podem ser aceitos uma vez pela conta destinatária. A perda do último profissional ativo interrompe o acompanhamento. Veja o [contrato de acesso](../api/api.md) e as [condições de recuperação](../privacy/data.md). Uma sessão previamente aberta pode permanecer offline até nova verificação. A demonstração pública do site funciona sem perfil.

### 2. Atividade

Entre os [onze jogos](../admin/expansao.md), o Kids oferece **Igual ou Diferente**, **Cena Certa**, **Adivinha**, **Palavras**, **Memória Auditiva** e **Monte a Frase**. Cada desafio conta uma vez, mesmo quando a criança tenta novamente. A síntese de voz em português é opcional. A dificuldade pode ser alterada na área do responsável. Repetir o áudio e pedir ajuda devem ser ações naturais. Evitar pressão de tempo, punições e competição entre crianças.

Cada tentativa concluída tem identidade própria, categoria, nível, acertos, erros, duração e horário. O histórico identifica dados sincronizados e pendentes. Reconexão não duplica conquistas. Antes da primeira atividade, mostrar um convite para começar. Uma falha de rede exige estado próprio.

### 3. Atendimento e família

Pro agenda o encontro no fuso do serviço. A família vê horário, confirmação e alterações. Caminho proposto da sessão: planejada → em andamento → concluída, com cancelamento registrado quando aplicável. Um conflito de agenda preserva os dados digitados.

Notas privadas ficam no contexto clínico. O profissional revisa o resumo e seleciona o que compartilhar. Correções mantêm a versão anterior, a autoria e o motivo durante a retenção aplicável. Tutores podem enviar uma observação vinculada à criança. Definir quem recebe e como dar retorno antes de habilitar mensagens.

### 4. Instituição

Escolas, clínicas e ONGs podem precisar de vários grupos por período. A coordenação administra seus grupos e a equipe autorizada. O relatório mostra período, população considerada, atividade e limitações. Suprimir recortes que identifiquem participantes, inclusive por diferença entre filtros. Uma eventual função clínica do coordenador exige vínculo clínico próprio.

## Decisões ainda abertas

| Decisão | Validar com | Antes de |
| --- | --- | --- |
| Substituição do último profissional e autorização de responsáveis | Produto, famílias e equipe de privacidade | Restrições finais do cadastro |
| Regras de especialidade, prescrição e campos clínicos | Profissionais habilitados e responsáveis pela revisão | Liberar funções clínicas |
| Áudios, faixa etária e acessibilidade dos jogos | Famílias, equipe especializada e testes supervisionados | Distribuição do Kids |
| Critério mínimo de agregação e exportações | Privacidade e instituição piloto | Mostrar dados coletivos |
| Licenças, boletos e contratação | Produto e operação | Cobrança ou oferta pública |

Biblioteca multimídia, relatórios preditivos, rankings, busca semântica e pagamentos ficam em descoberta. Só entram em uma entrega com objetivo, riscos e aceite definidos.

## Acompanhamento familiar v1

O Tutors mantém a criança no cabeçalho. Ao trocar, desmonta a tela anterior, consulta vínculos ativos e busca o conjunto do novo perfil. Revalida em foco, por atualização manual, a cada minuto em primeiro plano e ao receber evento de rodada. Falha de leitura oculta o painel. A sessão fica em memória. A revogação no servidor vale em cada consulta, mas uma tela já aberta pode demorar até a próxima leitura para refletir a mudança.

Hoje e os últimos sete dias seguem o fuso do aparelho. O recorte usa até cem rodadas recentes e sinaliza contagens parciais. A média e as conquistas vêm do histórico completo. Só o aparelho do Kids conhece sua fila local. A família vê as rodadas confirmadas. A agenda confirma uma versão específica do horário. Mensagens têm destinatário vinculado e identificador de reenvio. Relatórios só aparecem para a conta selecionada pelo profissional. A família aceita o convite de acesso ao perfil existente.

## Atendimento profissional v1

O Pro lista pacientes vinculados e a agenda local. A busca por nome ignora acentos após carregar as páginas autorizadas. Cadastro mínimo e aceite de convite exigem confirmação explícita. A família seleciona o profissional para mensagens. O profissional pode convidar um responsável e encerrar o próprio vínculo. A tela de paciente separa agenda, notas, relatórios, atividade e família.

Após o início do atendimento, uma anotação privada exige retorno e releitura da versão persistida. Em caso de conflito, comparar antes de aplicar alterações. Correções exigem motivo. Só um atendimento concluído admite relatório. Revisar o resumo sem notas privadas e escolher um responsável antes de liberar. Uma correção retira o acesso anterior. Não há exportação de prontuário, prescrição, avaliação clínica automática ou transferência de notas privadas para outro profissional. Rascunhos ficam em memória e podem ser perdidos ao expirar a sessão.
