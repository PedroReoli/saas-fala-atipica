# Dados, acesso e privacidade

[Documentação](../README.md) / [Privacidade e segurança](README.md)

<details>
<summary>Nesta página</summary>

- [Decisão local de engenharia · 20/12/2026](#decisão-local-de-engenharia--20122026)
- [Estado anterior à S05](#estado-anterior-à-s05)
- [Esboço lógico para revisão](#esboço-lógico-para-revisão)
- [Roteiro proposto de migração](#roteiro-proposto-de-migração)
- [Revisão obrigatória antes do piloto](#revisão-obrigatória-antes-do-piloto)
- [Contexto institucional de desenvolvimento](#contexto-institucional-de-desenvolvimento)

</details>

A revisão 036 amplia os registros de [família](../product/familia.md), [oficina](../product/studio.md), [observações](../product/objetivos.md), [recursos](../product/recursos.md), [comercial](../admin/comercial.md) e [operações](../admin/central.md). Consulte o [inventário para avaliação de impacto](impacto.md) e a [compatibilidade](../api/compatibilidade.md).

A [migração 012](../../Apps/api/migrations/012-admin-totp.sql) registra um resumo da chave TOTP e o último intervalo usado. As [filas de rodadas](../../Apps/Kids/README.md) protegem novas gravações. A proteção web depende do perfil e da origem. O PIN de ajustes não autentica um responsável. Confira [backup](../operations/backup.md) e [auditoria](auditoria.md) para a custódia dos arquivos e as limitações do modelo.

[Arquitetura](../engineering/architecture.md) · [Contrato da API](../api/api.md) · [S05](../../.SPRINTS/05-api-data.md)

As migrações 022 a 025 incluem alocações por [unidade](../product/unidades.md), [condições da licença](../admin/pro-plans.md), [revisões privadas de objetivos](../product/objetivos.md) e [autorizações e mensagens entre profissionais](../product/conversas.md). A restauração encerra as conversas na cópia. A política de retenção desses dados e dos backups continua em revisão.

## Decisão local de engenharia · 20/12/2026

Codex escolheu SQLite via node:sqlite para desenvolvimento isolado em Node 22.23.5. O módulo emite aviso experimental. A VPS não dispõe de PostgreSQL instalado nem de acesso ao daemon Docker pelo usuário atual. O arquivo local permite testar integridade, disputa entre conexões e restauração sem alterar serviços. O escritor é serializado. Não extrapolar o desempenho para múltiplas instâncias. PostgreSQL e Supabase seguem candidatos para produção, sujeitos a revisão de concorrência, custos, residência, autenticação e operação.

As [migrações](../../Apps/api/migrations) têm número e checksum. Aplicação transacional, sem importar JSON. [Identidade](../../Apps/api/src/core/identity.js) usa scrypt com salt individual, token opaco aleatório e apenas seu digest no banco. Recuperação administrativa por resetPassword revoga sessões. Não há recuperação pública. Os convites vinculam contas já existentes por 24 horas e uso único. O [fluxo de licenças profissionais](../api/api.md) exige um profissional licenciado para criar a criança e liberar a família.

A [migração 013](../../Apps/api/migrations/013-pro-licenses.sql) cria pro_licenses e as visões licensed_pros e care_links. Nenhuma conta existente ganha aprovação automática. O migrador recusa equipes com mais de cinco profissionais não revogados, sem escolher quem deve sair. Antes da transição, ensaie a restauração em uma cópia isolada, reconcilie essas equipes com autorização, revise perfis sem profissional ou responsável e planeje a aprovação dos pedidos. Se a aplicação da migração falhar, a transação reverte. Para retornar à versão anterior após a confirmação, suspenda escritas, preserve as alterações posteriores e recupere a cópia correspondente em ambiente isolado com a versão compatível. Reconcilie as autorizações antes de reabrir. A versão anterior permite acesso sem a licença individual.

### Recuperar uma equipe sem vaga ou sem licença vigente

A [migração 016](../../Apps/api/migrations/016-continuity.sql) acrescenta uma autorização pendente por equipe. Um vínculo profissional suspenso ou vencido continua ocupando uma das cinco vagas. A família não precisa reativá-lo para substituí-lo. Em **Trocar criança → Trocar ou recuperar profissional**, o responsável ainda vinculado pode consultar a equipe mesmo após interrupção do acesso clínico. Sem profissionais na equipe, pode autorizar a entrada de um novo. Se não existir responsável vinculado disponível, interrompa o processo e solicite revisão de identidade, representação e continuidade por canal privado. Não crie perfil duplicado.

O [contrato de continuidade](../../Apps/api/src/identity/continuity.js) admite apenas sessão de responsável em /api/v1/continuity. GET pagina os próprios perfis e informa nomes, disponibilidade dos profissionais e eventual identificador e expiração da autorização. Não retorna diagnóstico, prontuário, endereço, valor ou justificativa de suspensão. POST exige childId, outgoing (nulo apenas se não há profissional), email de uma conta licenciada externa à equipe e confirmação consent igual a true. O código pessoal vale 24 horas e é exibido uma única vez. A base guarda seu resumo SHA-256. Não compartilhe o código em canais públicos. DELETE com childId e requestId permite a qualquer responsável ainda vinculado cancelar a autorização exata. A troca de membros invalida a autorização e pedidos vencidos não são aceitos, podendo ser substituídos. Uma autorização vencida pode permanecer armazenada até troca, cancelamento ou nova emissão. Revisar retenção antes do piloto.

O novo profissional usa **Aceitar convite** no PRO. A API confere novamente licença, conta destinatária, prazo, vínculo de quem autorizou e capacidade. A transação revoga a saída e ativa a entrada sob a mesma auditoria. Em caso de erro, inclusive de auditoria, preserva os vínculos e a autorização anteriores. As regras de desligamento cancelam horários planejados, fecham mensagens e retiram compartilhamentos do profissional que sai. A equipe nova consulta apenas o que o contrato atual permite. A família atualiza a lista ao fechar a tela. A autorização operacional da troca não resolve por si só a base legal do tratamento.

Os logs HTTP vão para stdout com rota parametrizada, duração, resultado e correlação. Auditoria interna separada registra operações de domínio confirmadas e eventos de identidade. O [procedimento de cópia](../operations/operations.md) confere integridade, chaves e contagens. A cópia restaurada invalida sessões e convites pendentes e não substitui a base ativa. A base ativa e o backup create ficam em claro. O backup seal oferece cópia cifrada e ensaio de recuperação. Consulte o [inventário e atendimento de direitos](../admin/expansao.md) e as [sessões administrativas](../../Apps/api/ADMIN.md). Usar somente dados sintéticos. Definir criptografia, chaves, retenção e recuperação de desastre antes de qualquer dado real.

## Estado anterior à S05

No MVP, [jsonService](../../.old-archives/mvp/api-25f3814/services/jsonService.js) usa `Apps/Mockup`. Existem também cópias em `Apps/Kids/mockup-data` e `Apps/Tutors/mockup-data`. Não havia migração SQL nessa revisão. O [estudo de Supabase](../../.old-archives/mvp/docs/%5BMIGRACAO-SUPABASE%5D.md) é uma proposta. PostgreSQL com Supabase é o candidato inicial. Confirmar provedor, custos, residência dos dados, backups e papéis antes de adotar.

### Falhas observadas no MVP

A [S01](../../.SPRINTS/01-baseline.md) reproduziu dois casos em arquivos sintéticos. Se a leitura dos usuários falha depois da escrita, a rota Kids responde 500 e a tentativa permanece no histórico. Se o JSON do progresso está truncado, a consulta retorna 200 com histórico vazio e o envio seguinte substitui o histórico anterior. Reenviar após erro pode duplicar a atividade. A migração precisa preservar o original, rejeitar arquivos inválidos e conferir a identidade de cada tentativa.

A [S02](../../.SPRINTS/02-foundation.md) corrigiu o destino do log HTTP para `Apps/logs` e testou a remoção da query. Os registros de console dos roteadores ainda exigem revisão. Retirar um arquivo do índice não apaga o histórico Git.

## Esboço lógico para revisão

| Domínio | Entidades propostas | Garantia a testar |
| --- | --- | --- |
| Acesso | Identidades, perfis, crianças, vínculos de responsáveis e profissionais | Vínculo com finalidade, início, revogação e autor. Identidade vem do servidor |
| Atividades | Jogos, versões, tentativas e conquistas | Chave única por criança e tentativa. Duração em segundos e horário em UTC. Reenvio sem duplicar |
| Atendimento | Agenda, sessões, notas e versões de relatórios | Transações, controle de edição concorrente, conteúdo privado separado do resumo compartilhado |
| Compartilhamento | Autorizações, destinatários e convites | Escopo por recurso, validade, revogação e uso único |
| Instituições | Instituições, equipe, grupos e matrículas | Integridade entre grupo e instituição. Agregados só para a população autorizada |
| Operação | Auditoria de acesso e entrega de eventos | Identificador de correlação, ator, ação, resultado e data, sem conteúdo clínico |

### Matriz desejada de acesso

| Recurso | Kids | Tutor vinculado | Pro vinculado | Gestor institucional |
| --- | --- | --- | --- | --- |
| Atividade | Jogar no próprio perfil | Consultar resumo | Consultar o permitido | Somente agregado aprovado |
| Agenda | Lembrete permitido | Consultar e confirmar | Criar e administrar no próprio escopo | Sem agenda clínica privada |
| Anotação clínica | Negado | Negado | Segundo atribuição clínica | Negado |
| Relatório liberado | Negado | Ler se destinatário ativo | Criar e compartilhar no próprio escopo | Sem relatório individual |
| Grupo | Negado | Negado por padrão | Apenas atribuições explícitas | Administrar os da própria instituição |

Cada operação verifica identidade, ação, vínculo ativo, recurso e campos no servidor. Funções em mais de uma instituição exigem contexto validado. Testar leitura e escrita por ID, listagem, anexos, exportação, cache e eventos. Se adotado Supabase com acesso direto, testar também políticas de linha e armazenamento com os papéis reais previstos. Chaves administrativas ficam fora dos clientes.

## Roteiro proposto de migração

1. Inventariar dicionário, finalidade e origem de cada campo. Separar dados sintéticos, exemplos, respostas sem origem confirmada e dados identificáveis. Não importar automaticamente o acervo do MVP.
2. Construir migrações versionadas para banco vazio. Aplicar em base descartável com duas famílias e duas instituições sintéticas. Criar chaves estrangeiras, restrições de domínio e unicidade. Testar vínculos revogados e tentativas concorrentes.
3. Mapear identificadores e datas. Simular a conversão em lote, conferir contagens por vínculo, detectar órfãos e registrar rejeições sem conteúdo privado. Repetir a carga e verificar idempotência.
4. Migrar um fluxo por vez. Comparar leituras e resumos com valores sintéticos conhecidos. Só habilitar o consumidor após verificar a autorização e desativar respostas fictícias.
5. Antes de qualquer operação real, aprovar janela, responsáveis, cópia protegida e destino de restauração. Ensaiar restauração em outro ambiente, medir tempo e verificar integridade. Se falhar, suspender a mudança. Reverter código não restaura dados.

## Revisão obrigatória antes do piloto

Registrar finalidades, dados mínimos por tela, base de tratamento a validar, participação do responsável, acesso, correção, retenção, descarte e canal de atendimento. Definir o que fazer ao encerrar um vínculo e como reconciliar histórico clínico com obrigações de retenção. Validar com responsáveis qualificados antes de aceitar dados reais.

Mascarar logs e métricas, manter acesso restrito a backups e definir responsáveis por incidentes. Auditar ações sensíveis separadamente dos logs técnicos. Não registrar texto de prontuário, respostas livres de pesquisa, senhas ou credenciais em evidências e chamados. Este documento descreve controles a construir e testar.

## Contexto institucional de desenvolvimento

As migrações [004](../../Apps/api/migrations/004-institution.sql) e [005](../../Apps/api/migrations/005-collective.sql) separam equipe, grupos, convites, matrícula e resultado mensal. Uma conta pode pertencer a várias instituições. A API valida o vínculo da organização selecionada em cada operação. Apenas a titularidade delega acesso de equipe. A coordenação e a titularidade cadastram grupos ou turmas. O profissional vinculado à equipe tem consulta. O responsável revisa o convite e autoriza a matrícula de uma criança vinculada. Encerrar o grupo ou revogar a autorização encerra a matrícula. Nenhuma lista nominal infantil é entregue à equipe.

Hipótese para dados sintéticos, sujeita a aprovação. Usar somente mês UTC encerrado, organização inteira e crianças distintas. A participação mede quem teve pelo menos uma rodada durante uma matrícula válida naquele mês. Com menos de dez crianças, cinco participantes ou cinco sem participação, ocultar todas as faixas. O primeiro resultado habilitado, inclusive se oculto, permanece fixo para o período. Novas rodadas atrasadas não mudam essa fotografia. Sem recorte por grupo ou exportação. O limiar não garante anonimato, sobretudo entre organizações sobrepostas ou com conhecimento externo. Antes de um piloto, avaliar comparação entre meses, retenção, bases de tratamento e risco de reidentificação.
