# Acompanhamento em casa e no consultório

[Documentação](../README.md) / [Produto e jornadas](README.md)

## Família

O Tutors inicia na criança ativa. Em **Hoje → Abrir diário de casa**, escolha o profissional, confira o nome e selecione um tema. A pergunta serve de inspiração. O botão de envio só aceita texto além do título. O registro é uma mensagem e chega apenas ao destinatário da conversa. O filtro local usa o título padronizado e a autoria nas mensagens recentes. Editar o título pode retirar o registro desse filtro. O rascunho permanece na memória do aplicativo enquanto o vínculo estiver disponível na tela da família.

A agenda mostra os próximos sete dias no horário do aparelho e permite avançar até 52 semanas. A lista completa continua disponível para confirmar presença. Em **Progresso**, os destaques de participação usam até 100 rodadas sincronizadas, sem pontuação comparativa entre crianças.

## Profissional

- **Pacientes** permite encontrar crianças sem próxima sessão agendada. Atualize o painel para conferir mudanças feitas em outra sessão. Na agenda, repetir uma sessão sugere a próxima semana no horário local. Cada novo horário exige revisão e confirmação individual.
- **Notas** inclui um roteiro opcional de anamnese com perguntas para cinco áreas. Apenas o texto escrito pelo profissional integra a anotação privada.
- **Plano** permite escolher uma de onze atividades para casa. A aplicação da ideia preenche o editor com situação pausada. É preciso escolher a situação e salvar para alterar o plano. Cada profissional pode editar até cinco posições por criança. Objetivos pausados permanecem privados.
- **Atividades** compara dois intervalos consecutivos de sete ou trinta dias corridos no fuso do aparelho. O intervalo atual inclui hoje até o momento da consulta. A primeira página usa até 100 rodadas. O filtro por jogo e nível mostra os acertos na primeira tentativa. Uma amostra parcial pode omitir registros. Os números descrevem participação e desempenho nas atividades. A seleção apresenta uma ressalva por jogo. No Tutors, a família vê cada rodada sem uma média global entre jogos. Veja as [decisões da revisão](../references/decisoes.md).
- **Relatórios** permite montar um modelo por conta com tópicos de diferentes áreas, na ordem escolhida. Só os títulos de um catálogo fechado ficam no armazenamento local do navegador. É possível apagá-los pelo editor. Nenhum texto clínico entra nessa preferência.
- **Imprimir ou salvar PDF** pede confirmação, relê o relatório na API e confere autor, criança, atendimento, versão e conteúdo. A folha é montada temporariamente com o resumo, orientação, profissional, criança, data e versão. A opção PDF depende do sistema de impressão. A API registra a leitura. O sistema operacional controla a saída e a guarda do arquivo. Não é possível confirmar a impressão nem revogar cópias pelo aplicativo. Evite dispositivos compartilhados.

## Propostas para a rotina e revisão pela equipe

**Plano → Montar prancha de comunicação.** Use o [editor](../../Apps/Pro/src/clinical/BoardBuilder.tsx) para combinar até seis frases distintas de até 48 caracteres com o mesmo catálogo de 30 desenhos do Kids. Imprima os cartões ou acrescente as sugestões ao texto do objetivo. A montagem é temporária e reinicia ao mudar de posição ou sair do plano. O texto incorporado segue a regra normal de salvamento e compartilhamento do plano. O editor preserva o texto existente e recusa duplicidade ou extensão acima de 500 caracteres. Revise as frases antes de imprimir ou disponibilizar. O responsável reproduz as escolhas na [prancha do Kids](universo.md), sem alteração remota do aplicativo infantil.

**Plano → Biblioteca de atividades para casa.** Imprima as onze propostas ou escolha uma para abrir a ficha individual. Cada ficha apresenta um objetivo, uma brincadeira, a possibilidade de pausa e perguntas para uma conversa posterior. O [gerador de fichas](../../Apps/Pro/src/clinical/HomePractice.tsx) recebe apenas a chave do catálogo. Não inclui nomes, notas, rascunhos ou dados da criança. Desative cabeçalhos e rodapés da impressora, pois o navegador pode acrescentar o endereço da página. O PDF depende da caixa de impressão do dispositivo.

**Relatórios → Adaptar uma atividade para a família.** Em um atendimento concluído, selecione uma brincadeira e uma forma de participação. As onze opções combinadas com três tipos de apoio oferecem 33 exemplos. O botão de inclusão acrescenta o texto à orientação do rascunho e preserva o que já foi escrito. É possível editar antes de salvar. O editor recusa duplicação literal e excesso de 2.000 caracteres. A escolha não faz inferências a partir dos dados clínicos. O compartilhamento permanece uma ação separada para uma conta autorizada. Confira a [base das propostas de mediação](../references/mediacao.md).

**Plano → Comparar observações por habilidade → Comparar por mês.** A série privada considera os últimos doze meses com registros em UTC para o mesmo profissional, criança, posição, versão, habilidade e prazo. O painel soma ocorrências e divide pelo total de oportunidades. Por exemplo, zero de uma e nove de nove correspondem a nove de dez no conjunto. Meses sem registro ficam ausentes. Confira o contexto, o auxílio e se o mês atual está completo antes de comparar. A frequência observada não demonstra eficácia terapêutica.

**Equipe → Plano conjunto.** Uma dupla com conversa autorizada pode iniciar um novo rascunho a partir do objetivo e das contribuições de um registro anterior. Preencha novamente os responsáveis e a data de revisão. Publicar cria um novo registro na mesma conversa e preserva o anterior. Não há envio automático ao Tutors, ao Kids ou à instituição.

## Verificação local

Use dados sintéticos e os builds web apontados para a API local em 127.0.0.1 na porta 18309. Execute em sequência com as portas 8081 e 18309 livres e CHROME apontando para o Chromium do ambiente. Os testes usam banco em memória. A impressão é interceptada para verificar a folha sem enviar dados a uma impressora.

```sh
NODE_ENV=test node scripts/browser/pro-followup.cjs Apps/Pro/dist
NODE_ENV=test node scripts/browser/tutors-followup.cjs "$TUTORS_WEB"
```

## Atendimento interno do Pro

Na área **Atendimento profissional**, uma conta Pro autenticada pode pedir ajuda mesmo enquanto aguarda licença ou renovação. Os assuntos são licença, fatura, acesso, orientação de uso e problema técnico. A equipe administrativa vê o e-mail da conta e o assunto. Não há texto livre, identificador de criança, anexo, envio externo ou acesso ao prontuário por esse canal.

Em **Admin → Atendimento profissional**, escolha a situação para consultar os chamados mais antigos primeiro. Inicie a análise e, depois de agir, marque como resolvido ou encerre sem solução. O profissional pode atualizar a lista de protocolos para consultar o resultado. Uma decisão final não é reaberta. Um novo pedido pode ser criado após o encerramento. As alterações não concedem licença nem modificam faturas.

| Rota com prefixo /api/v1 | Acesso e comportamento |
| --- | --- |
| GET /pro/support | Pro lê os próprios protocolos, mais recentes primeiro. |
| POST /pro/support | Pro informa category e requestId UUID. Nova tentativa com a mesma chave e assunto devolve o mesmo protocolo, inclusive após encerramento. Mudar assunto com a mesma chave ou abrir outro protocolo ativo do mesmo assunto resulta em 409. |
| GET /admin/support | Admin filtra por status, inicialmente received. As duas listagens usam offset a partir de zero e páginas de 20. |
| PATCH /admin/support/:id | Admin envia a versão atual em version e uma action. De received vai para review, daí para resolved ou closed. Uma transição inválida ou com versão vencida retorna 409. |

A [migração 020](../../Apps/api/migrations/020-support.sql) cria tabela e índices próprios. A auditoria registra a leitura e os eventos de abertura, repetição e decisão em transação com o protocolo. Para ações administrativas registra também o identificador da conta afetada. Não registra o e-mail nem o conteúdo da requisição. Consulte os [testes de suporte](../../Apps/api/test/support.test.js). O prazo de retenção e a rotina de descarte de protocolos precisam de definição operacional.

### Avisos e ajuda no Tutors

Na tela **Hoje**, abra **Avisos e ajuda**. Por padrão aparecem lembretes discretos de atendimento nas próximas 24 horas e de horários futuros aguardando confirmação. Ative a opção de brincadeira para saber quando houver atividade sincronizada no dia local. O painel também explica como encontrar orientações, acompanhar uma brincadeira, fazer uma pausa e falar com o profissional pelo diário.

Essas preferências ficam em memória durante a sessão. Cada perfil tem suas próprias escolhas. Trocar de criança e voltar preserva os ajustes. Sair da conta, recarregar o aplicativo ou atualizar a lista de perfis após a perda do vínculo descarta os ajustes correspondentes. Os avisos usam a agenda e o histórico que a tela já recebeu, sem requisições adicionais, mensagens clínicas, notificações externas ou lembretes fora do aplicativo. A atualização depende da sincronização normal da tela.
