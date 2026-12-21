# Expansão do FalaAtípica · 20/12/2026

[Documentação](../README.md) / [Administração e licenças](README.md)

<details>
<summary>Nesta página</summary>

- [O que mudou para cada público](#o-que-mudou-para-cada-público)
- [Escopo de privacidade](#escopo-de-privacidade)
- [O que a auditoria demonstra](#o-que-a-auditoria-demonstra)
- [Capacidade e evolução](#capacidade-e-evolução)
- [Proteção de dados nas novas jornadas](#proteção-de-dados-nas-novas-jornadas)

</details>

**Histórico da revisão 84f660c.** Consulte a [atualização de produção](../release/producao.md) para as mudanças de MFA, proteção de fila, cópias agendadas e trilha de auditoria.

[Operação](../operations/operations.md) · [Admin](../../Apps/Admin/README.md) · [Homologação privada](../release/hosting.md) · [Evidências](../../.SPRINTS/evidencias/expansao)

**Decisão de engenharia** — Aprovar testes com perfis sintéticos em uma máquina isolada. Manter o lançamento suspenso. A candidata inclui sete pacotes. A API local é deliberadamente restrita a desenvolvimento e teste. A [avaliação anterior](../release/release.md) retrata seis pacotes em outra revisão.

## O que mudou para cada público

| Público | Uso e limite | Referências e roteiro |
| --- | --- | --- |
| Criança | Onze jogos no total. Trilha das Sílabas trabalha segmentação, Casa das Rimas compara finais, Cesto das Coisas agrupa itens, Antes e Depois ordena ações e Mapa dos Bichos trabalha posições. As pistas são graduais e a voz é opcional. A criança pode pausar. | [Kids](../../Apps/Kids/README.md), [W3C sobre acessibilidade cognitiva](https://www.w3.org/TR/coga-usable/) e [guia de leitura do IES](https://ies.ed.gov/ncee/wwc/PracticeGuide/21) |
| Família | Uma pergunta para conversar depois da brincadeira, orientação do profissional em separado e resumo semanal por jogo. Até 100 rodadas recebidas, com aviso de janela parcial. Sem pontuar os pais. | [Tutors](../../Apps/Tutors/README.md) e [painel familiar da Khan Academy](https://support.khanacademy.org/hc/en-us/articles/360039664491-What-can-I-do-from-the-Khan-Academy-Parent-Dashboard) |
| Profissional | Modelos editáveis de psicologia, fonoaudiologia, terapia ocupacional, pedagogia e psicopedagogia. Revisar texto, finalidade e destinatário antes de liberar. A nota privada permanece separada. | [Pro e referências por área](../../Apps/Pro/README.md), [modelos do SimplePractice](https://support.simplepractice.com/hc/en-us/articles/360034957931-Comparing-SimplePractice-features-by-plan) |
| Instituição | Próximo passo por função, filtros de equipe, grupos e categorias e contagem de resultados. Conferir o identificador em caso de homônimos. O vínculo com a organização não abre o prontuário. | [Institution](../../Apps/Institution/README.md) e [filtros do Moodle](https://docs.moodle.org/402/en/Enrolled_users) |
| Operação | Painel separado de contas, bloqueios, licenças, mensalidades contratadas, protocolos e trilha de auditoria. A soma comercial exclui contratos suspensos e vencidos. Não comprova recebimento. | [Contrato administrativo](../../Apps/api/ADMIN.md) |

Para o aceite, observar com autorização e supervisão se a criança entende a tarefa sem voz, pede ajuda e interrompe quando deseja. Revisar vocabulário, pronúncia regional e dificuldade em português brasileiro. Conferir com famílias se a janela parcial e a mensagem do profissional são compreensíveis. Cada área precisa validar os modelos, o sigilo e a finalidade. Repetir com leitor de tela e aparelhos físicos. As referências de mercado orientaram escolhas de interface. Os jogos não medem diagnóstico, desenvolvimento ou eficácia terapêutica.

## Escopo de privacidade

Inventário técnico para revisão pelo controlador. A [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) orienta finalidade, necessidade, bases legais, direitos, registro das operações e segurança. Avaliar separadamente os arts. 7º, 11 e 14 conforme cada finalidade e tipo de dado. Documentar o melhor interesse da criança em cada caso conforme o [Enunciado da ANPD](https://bibliotecadigital.mj.gov.br/bitstream/1/10215/2/Enunciado_ANPD_2023_1.html). Vínculo técnico e aceite de convite não comprovam representação legal ou consentimento válido.

| Dados e finalidade | Acesso previsto | Pendência antes de uso real |
| --- | --- | --- |
| Conta, sessão e vínculo para autenticação | Titular e operações autorizadas. O Admin gerencia cadastro e bloqueio | Confirmar identidade e representação, definir recuperação, encerramento e descarte |
| Partidas, fila local e tempo para acompanhamento | Criança e adultos vinculados, conforme a rota | Minimizar dados no dispositivo, proteger armazenamento e resolver perda ou troca de aparelho |
| Notas, agenda e relatórios para atendimento | Profissional autorizado e destinatário apenas do conteúdo liberado | Tratar como potencialmente sensível. Validar sigilo, prazos por profissão, bases e correção de registros |
| Equipes, matrículas, agregados e contratos | Organização no seu escopo e Admin no contrato | Rever reidentificação por cruzamento de turmas e separar retenção financeira |
| Auditoria, protocolos e cópias para prestação de contas e continuidade | Operação restrita, painel com projeção reduzida | Definir acesso, retenção, expurgo autorizado, reconciliação de exclusões após recuperação e guarda das chaves |

Cada finalidade exige responsável, base documentada, prazo ou critério de retenção, destino e registro de terceiros. Mapear operadores, localização, eventual transferência internacional, avisos em linguagem acessível e avaliação de impacto com a equipe de privacidade. Google é opcional no Admin. Não existe descarte automático. Atualmente os dados persistentes permanecem até uma ação operacional. O banco do ensaio HTTPS desaparece ao encerrar o processo. Limpar também o perfil do navegador.

### Como atender um pedido

1. Em Tutors, abrir Minha privacidade. O titular adulto pode solicitar acesso, correção, remoção ou revogação. O sistema reaproveita o protocolo do mesmo tipo que estiver pendente. Acompanhar no painel Admin.
2. Iniciar análise, verificar identidade e poderes de representação por canal privado e identificar escopo, prazos e deveres de preservação. Registrar em sistema restrito quem assumiu, prazo e fundamento, sem anexar documentos ao log técnico.
3. Executar a medida cabível ou justificar a decisão, comunicar por canal verificado e só então marcar como respondido. O estado não envia mensagens, exporta dados ou apaga registros. O protocolo cobre a conta do adulto. Solicitações sobre dependentes e os demais direitos exigem atendimento humano.

### Incidente

Conter a exposição, suspender acessos afetados, preservar evidências restritas, registrar horários, dados e titulares potencialmente atingidos e acionar imediatamente o controlador. Avaliar risco ou dano relevante. Quando a comunicação for devida, o [procedimento da ANPD](https://www.gov.br/anpd/pt-br/anpd/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis) prevê, em regra, três dias úteis para comunicação pelo controlador à ANPD e aos titulares, observadas as regras aplicáveis. Documentar a decisão, contenção, recuperação e acompanhamento. Ainda faltam responsáveis de plantão, canais e simulação com a organização.

## O que a auditoria demonstra

Use X-Request-Id da resposta para localizar a operação na saída HTTP e no painel. Rota parametrizada, resultado e tempo permitem investigar sem guardar corpo da requisição. A [camada HTTP](../../Apps/api/src/core/http.js) registra operações de domínio na transação, recusas 401, 403 e 404 das rotas registradas e a identidade quando conhecida. O [canal de eventos](../../Apps/api/src/core/events.js) registra recusas de acesso e emissão de avisos. Uma emissão não comprova leitura. Sessão e vínculo são revalidados antes da entrega. O bloqueio revoga sessões e desconecta a conta. O Admin não participa desse canal. A orientação de minimização segue a [OWASP sobre logs](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) e a [OWASP sobre WebSocket](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html).

A cobertura é parcial. Recusas anteriores à rota, como limite HTTP, podem aparecer só no log técnico. Operações internas, eventos e linhas antigas podem ficar sem correlação HTTP. Não há registro de toda leitura offline nem das ações diretas do operador do sistema de arquivos. Os gatilhos SQLite impedem mutações comuns na trilha, mas um administrador do arquivo pode removê-los. O arquivo de operações do menu é local. Para produção, separar o destino de auditoria, proteger a retenção contra alteração, registrar acesso operacional, testar alertas, impor MFA administrativo e revisar recuperação e revogação da identidade externa.

## Capacidade e evolução

Execute `node scripts/checks/check-concurrency.cjs` após instalar a API. O ensaio cria seu próprio SQLite em disco e escuta em porta aleatória de loopback. Faz 12 lotes de oito operações, repete duas vezes cada uma das 24 partidas e consulta o histórico 48 vezes. Confere também uma leitura negada a outra família e a correlação de 97 respostas. O p95 mede somente os lotes locais, sem login, proxy ou dispositivos. Consulte o [registro](../../.SPRINTS/evidencias/expansao/execucao.txt).

O escritor SQLite, a auditoria inclusive nas leituras e a varredura das conexões por aviso limitam a expansão. O limite do proxy é compartilhado neste ensaio. Antes de adicionar réplicas, medir latência, contenção, fila, tamanho de auditoria e conexões simultâneas com metas acordadas. Validar migração para banco compartilhado, revogação e limites distribuídos, adaptador de eventos entre instâncias, chaves comuns protegidas, isolamento por organização, falha de nó e recuperação. Consulte [limites do SQLite](https://www.sqlite.org/whentouse.html) e [topologia do ensaio](../release/hosting.md). A implantação pública, o provedor e as metas de recuperação continuam em aberto.

## Proteção de dados nas novas jornadas

A [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) e o [Enunciado CD/ANPD 1 de 2023](https://www.in.gov.br/web/dou/-/enunciado-cd/anpd-n-1-de-22-de-maio-de-2023-485306934) orientam a análise. A equipe deve justificar o melhor interesse da criança em cada operação e identificar a hipótese legal aplicável, inclusive para dados sensíveis. A confirmação de uma troca de profissional no Tutors autoriza aquela ação no produto. Sozinha, não valida representação legal nem resolve as bases de tratamento.

| Operação | Informações e finalidade | Quem pode consultar | Controle anterior ao piloto |
| --- | --- | --- | --- |
| Plano | Objetivo, orientação, jogo e andamento para coordenar o acompanhamento | Autor, equipe habilitada e responsáveis vinculados. Kids recebe somente jogos ativos | Revisar orientação antes de publicar. Evitar inserir diagnóstico nos textos compartilhados. Definir guarda e retirada de acesso offline |
| Troca | Contas de origem e destino, criança, autor, prazo e resumo do código para autorizar a troca | Responsável vinculado e profissional destinatário no aceite | Validar representação, conflitos entre responsáveis, recuperação sem responsável e descarte de códigos expirados |
| Preferências | Som, ritmo, dificuldade e contraste visual do menu para adaptar o jogo | Aparelho local, por conta e perfil no armazenamento seguro nativo | Testar aparelhos compartilhados, limpeza, reinstalação e recursos assistivos. Não inferir diagnósticos pelas escolhas |
| Credenciamento e cobrança | Método de conferência, operador, datas e valores do contrato e faturas | Admin e respectivo profissional, sem anexos documentais na plataforma | Definir fontes autorizadas de comprovação, retenção contratual e fiscal, correção de baixa e conciliação |
| Patrocínio | Conta destinatária e quantidades trimestrais declaradas por projeto | Admin e gestor destinatário | Conferir a conta e os totais antes de publicar. Não conceder vínculo com instituição ou criança como requisito do patrocínio |
| Auditoria e sessões | IDs, categoria, horário e decisão para investigar acesso e proteger contas | Admin, com resumo da própria conta para adultos | Definir guarda de logs, custódia, limites de uso e revisão periódica de acesso |

O [aviso em linguagem simples](../../Apps/site/src/app/privacidade/page.tsx) descreve a demonstração e os controles existentes. Antes de receber dados reais, formalizar controlador e operadores por finalidade, contato de privacidade, fluxos de terceiros, critérios de retenção, procedimento de incidente e avaliação de impacto. Não foi feita validação jurídica. As [orientações da ANPD sobre direitos](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares) complementam o procedimento de atendimento. Conferir a própria conta não substitui a resposta completa a um pedido de acesso.
