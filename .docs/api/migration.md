# Transição das 42 operações do MVP

[Documentação](../README.md) / [API e integração](README.md)

<details>
<summary>Nesta página</summary>

- [Como ler a matriz](#como-ler-a-matriz)
- [Conta e Kids](#conta-e-kids)
- [Responsáveis](#responsáveis)
- [Profissionais](#profissionais)
- [Sincronização](#sincronização)
- [Critérios para migrar as telas](#critérios-para-migrar-as-telas)

</details>

[Contrato da API](api.md) · [Dados](../privacy/data.md) · [S05](../../.SPRINTS/05-api-data.md)

O corte da S05 desativa os roteadores de demonstração. As operações de negócio passam a usar `/api/v1`. Health e Swagger ficam fora desse prefixo. As chamadas do MVP exigem atualização dos clientes. Trocar só a URL preservaria formatos e permissões incorretos. Não importar os JSON nem reativar as rotas antigas como alternativa em caso de erro.

## Como ler a matriz

A primeira coluna inclui o método e o caminho antigo após `/api`. Na última, prefixar os caminhos novos com `/api/v1`, salvo health. Para encurtar a tabela, substituir `C` por `/children/:childId` e `A` por `/children/:childId/appointments/:appointmentId`. Cada operação por criança exige vínculo ativo. O servidor obtém a conta da sessão. Um gestor institucional não recebe acesso clínico pelo cargo.

A coluna de origem identifica chamadas HTTP no código dos clientes em `25f3814`, incluindo adaptadores sem execução confirmada na interface. “Sem chamada” significa que a busca nos fontes dos clientes não encontrou referência direta. O [diagnóstico executável](../../.SPRINTS/01-baseline.md) cobre apenas parte dos caminhos.

- Kids, Tutors e Pro identificam seus respectivos serviços [Kids](../../.old-archives/mvp/kids-4e961bf/services/apiService.ts), [Tutors](../../.old-archives/mvp/tutors-706ff81/services/apiService.ts) e [Pro](../../.old-archives/mvp/pro-4fc0043/services/apiService.ts). “Dados Pro” indica [mockDataService](../../.old-archives/mvp/pro-4fc0043/services/mockDataService.ts), que também faz requisições.
- As telas de entrada são [LoginScreen do Kids](../../.old-archives/mvp/kids-4e961bf/screens/LoginScreen.tsx), [LoginScreen do Tutors](../../.old-archives/mvp/tutors-706ff81/screens/LoginScreen.tsx) e [LoginPage do Pro](../../.old-archives/mvp/pro-4fc0043/pages/LoginPage.tsx). As outras telas citadas ficam em [Tutors](../../.old-archives/mvp/tutors-706ff81/screens) e [Pro](../../.old-archives/mvp/pro-4fc0043/pages).
- Os destinos refletem os contratos de [acesso](../../Apps/api/src/identity/access.js), [atividades](../../Apps/api/src/care/activity.js) e [atendimento](../../Apps/api/src/care/clinical.js). Uma lacuna mantém a função no backlog. Os testes de integração e as telas têm aceite próprio.

## Conta e Kids

| Operação anterior | Origem | Escopo e destino |
| --- | --- | --- |
| `POST /auth/login` | Três telas de entrada | `POST /login` com e-mail e senha. Usar token individual e respeitar a expiração |
| `GET /auth/me` | Sem chamada | `GET /me` retorna o próprio perfil autenticado |
| `POST /auth/logout` | Sem chamada | `POST /logout` revoga a sessão apresentada. Limpar também o estado do cliente |
| `POST /kids/progress` | Kids | Somente perfil infantil em `POST C/attempts`. Reutilizar o mesmo requestId e conteúdo ao reenviar. O servidor calcula a pontuação |
| `GET /kids/progress/:userId` | Kids | `GET C/attempts` traz tentativas paginadas, média e total. Histórico vazio tem média nula |
| `GET /kids/games` | Kids | Lacuna do catálogo remoto. A lista de jogos aceita pela API valida tentativas. Conteúdo jogável e disponibilidade offline pertencem à S07 |
| `GET /kids/achievements/:userId` | Kids | Ler achievements de `GET C/attempts`. Os critérios mudaram. A conquista por pontuação perfeita do MVP não tem equivalente direto |
| `GET /kids/reminders/:userId` | [Lembretes](../../.old-archives/mvp/kids-4e961bf/services/remindersService.ts) | Lacuna. Definir quais orientações podem aparecer à criança sem revelar mensagens dos adultos |
| `PUT /kids/reminder/:reminderId/read` | Lembretes | Lacuna. A confirmação de leitura exige destinatário, lembrete persistido e regra de retenção |

## Responsáveis

| Operação anterior | Origem | Escopo e destino |
| --- | --- | --- |
| `GET /tutors/profile/:tutorId` | Tutors, AgendaScreen, ProgressScreen | Compor `GET /me`, `GET /children` e `GET C/attempts` da criança selecionada. Descartar respostas do perfil anterior |
| `GET /tutors/children/:tutorId` | Tutors | `GET /children` paginado com busca por nome, restrito à conta |
| `GET /tutors/progress/:childId` | Tutors, ProgressScreen, Dados Pro | `GET C/attempts` para responsável ou profissional vinculado. Não calcular totais por jogo com uma página incompleta |
| `GET /tutors/reports/:childId` | Tutors | `GET C/reports` e `GET C/reports/:reportId` limitados aos resumos liberados para esse responsável |
| `GET /tutors/tips` | Tutors | Orientação individual em relatório compartilhado. Lacuna de dicas por categoria até revisão do conteúdo editorial |
| `GET /tutors/support` | Tutors | Lacuna de FAQ, tutoriais e canais de suporte. Validar conteúdo e canal de atendimento antes de divulgar |
| `GET /tutors/settings/:tutorId` | Tutors | Lacuna. O perfil da conta não contém preferências sincronizadas |
| `PUT /tutors/settings/:tutorId` | Tutors | Lacuna. Definir campos permitidos e como reconciliar preferências de dispositivos diferentes |
| `GET /tutors/agendas/:tutorId` | AgendaScreen | `GET /appointments` da conta ou `GET C/appointments` para uma criança |
| `GET /tutors/child/:childId` | ChildProfileScreen | Cadastro mínimo em `GET /children`, histórico em `GET C/attempts`. Demais campos do perfil dependem de finalidade definida |
| `GET /tutors/devices/:childId` | Sem chamada | Lacuna. O inventário de dispositivos exige identificação confiável, revogação e política de retenção |
| `PUT /tutors/agenda/:agendaId/confirmar` | AgendaScreen | `PATCH A` com version e ação confirm. Somente responsável vinculado em atendimento planejado |

## Profissionais

| Operação anterior | Origem | Escopo e destino |
| --- | --- | --- |
| `POST /pro/patient` | Dados Pro | `POST /children` cadastra nome e vínculo do autor. Outros participantes precisam aceitar convite |
| `GET /pro/sessions` | DashboardPage, SessionsPage, Dados Pro | `GET /appointments` da conta, sem selecionar outro profissional por parâmetro |
| `GET /pro/dashboard/:professionalId` | Dados Pro | Compor `GET /children`, `GET /appointments` e `GET /reports`. Lacuna de indicadores globais sem cálculo validado |
| `GET /pro/patients` | Pro, Dados Pro | `GET /children` traz os vínculos ativos do profissional. Buscar atividades por criança |
| `GET /pro/patient/:patientId` | Pro, Dados Pro, NewSessionPage | Localizar em `GET /children`, consultar `GET C/attempts` e `GET C/contacts`. Sem ficha completa nem telefone do responsável |
| `POST /pro/session` | Pro, Dados Pro | `POST C/appointments`, depois `PATCH A` para iniciar e concluir. Anotações privadas em `POST A/notes` e `GET A/notes`. A tela antiga de notas não chamava a gravação |
| `GET /pro/reports/:patientId` | Pro, Dados Pro | `GET /reports` para lista, `GET C/reports` por criança e `GET C/reports/:reportId` para detalhe. Eliminar o paciente fictício all |
| `PUT /pro/patient/:patientId` | Pro, Dados Pro | Lacuna de edição cadastral. Definir campos, autoridade sobre o perfil compartilhado e histórico de correções |
| `GET /pro/medications` | Pro, Dados Pro | Lacuna. Não usar catálogo clínico sem origem, responsável e revisão profissional definidos |
| `POST /pro/medication` | Pro, Dados Pro | Lacuna. Cadastro de medicamento exige validação de atribuições e campos clínicos |
| `GET /pro/agendas/:professionalId` | Dados Pro | `GET /appointments` da conta ou `GET C/appointments` para a criança |
| `POST /pro/agenda` | NewSessionPage | `POST C/appointments` com início em UTC e duração em minutos. Tratar conflito antes de confirmar |
| `POST /pro/reminder` | Sem chamada | Lacuna de lembrete infantil. Para observação entre adultos vinculados usar `POST C/messages` com destinatário explícito |
| `PUT /pro/agenda/:agendaId` | Sem chamada | `PATCH A` com version e ação permitida. Reagendar remove confirmação. Recarregar com `GET A` em conflito sem descartar a edição |
| `POST /pro/partnership-token` | SettingsPage | Lacuna de parceria entre profissionais. `POST C/invitations` cria vínculo individual. O profissional só pode convidar responsável |
| `POST /pro/claim-partnership` | SettingsPage | Sem aceite de parceria genérica. `POST /invitations/accept` aceita convite pessoal para uma criança, de uso único e válido por 24 horas |
| `GET /pro/partnerships/:professionalId` | SettingsPage | Lacuna de diretório de parcerias. `GET C/contacts` lista destinatários permitidos no contexto da criança |
| `GET /pro/my-tokens/:professionalId` | SettingsPage | Lacuna de lista de convites. O código é entregue na emissão e o banco conserva somente seu resumo criptográfico |

## Sincronização

| Operação anterior | Origem | Escopo e destino |
| --- | --- | --- |
| `GET /sync/status` | Pro | `GET /api/health` verifica disponibilidade. Confirmar sincronização pela resposta da escrita e por nova consulta autorizada |
| `POST /sync/force` | Sem chamada | Sem disparo global. Retomar cada tentativa pendente por criança com a mesma chave em `POST C/attempts` |
| `GET /sync/history` | Sem chamada | Lacuna de histórico operacional. `GET C/attempts` mostra atividades confirmadas. A auditoria interna não é um histórico público |

## Critérios para migrar as telas

As S07 a S09 devem cobrir sessão expirada, vínculo revogado, troca de criança, rede interrompida e reabertura após salvar. Na revogação usar `DELETE C/links/:userId` conforme o papel. O Pro cria resumos em `POST C/reports`, corrige ou altera a liberação em `PATCH C/reports/:reportId` e consulta versões em `GET C/reports/:reportId/revisions`. Mensagens entre adultos usam `GET C/messages` e `POST C/messages`. Antes de liberar um cliente, testar que uma falha não mostra exemplos nem confirma uma escrita perdida.
