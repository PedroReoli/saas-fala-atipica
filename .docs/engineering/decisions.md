# Registros de decisões arquiteturais

[Engenharia](README.md) · [Arquitetura implementada](architecture.md) · [Revisão metodológica](../references/historico.md)

Registro de 27/12/2026. O estado descreve o código observado e as escolhas desta revisão local. Não atesta aprovação clínica, homologação ou publicação.

## ADR 01 · Domínios em uma API

**Contexto.** O vínculo que autoriza uma criança atravessa Kids, Tutors, PRO e Institution. Decidir em cada interface duplicaria regras. Distribuir cada domínio em um serviço acrescentaria comunicação e coordenação de transações.

**Decisão em uso.** O [servidor](../../Apps/api/server.js) compõe os domínios e o núcleo comum. A API aplica as decisões de acesso. A [política operacional](../../Apps/api/src/core/operating-policy.js) atende HTTP e Socket.IO. Manter serviços compartilhados independentes das rotas de negócio.

**Consequências.** Uma instalação pode operar em um host e uma mudança de API exige testar os clientes afetados. O [verificador](../../scripts/checks/check-reolicode.mjs) cobre dependências estáticas. Revisitar a topologia diante de contenção medida ou necessidade de múltiplos escritores, seguindo o [plano de banco](postgresql.md).

## ADR 02 · Demonstrações locais e independentes do Kids

**Contexto.** Uma família deve poder conhecer a atividade sem inscrição, perfil infantil ou licença. Abrir uma sessão de jogo real no site criaria dados sem contexto de cuidado e dependência do servidor.

**Decisão implementada nesta revisão.** Usar [amostras fixas](../../Apps/site/src/app/jogos/catalog.ts) e [estado temporário](../../Apps/site/src/app/jogos/Demo.tsx). As demonstrações não enviam respostas, não leem históricos e não concedem acesso ao Kids. O rascunho de colaboração é aberto no aplicativo de e-mail do visitante.

**Consequências.** Perde-se a rodada ao recarregar. Áudio, níveis e pontuação do aplicativo ficam fora da amostra. Atualizar a [matriz](../references/matriz.md) e os [testes](../../Apps/site/test/games.mjs) quando uma mecânica mudar. Reavaliar antes de propor coleta ou integração de contas.

## ADR 03 · Bibliografia estática com identificadores permanentes

**Contexto.** Citar por posição quebraria links ao ordenar os estudos. Abrir serviços bibliográficos durante a visita criaria dependência de rede e exporia as consultas do leitor.

**Decisão implementada nesta revisão.** O [catálogo](../../Apps/site/src/references.json) alimenta a página de ciência no build. Cada chave identifica uma obra, também em ABNT e BibTeX. A publicação de um novo estudo exige chave própria. Manter o acesso ao registro anterior com nota quando houver correção ou retratação.

**Consequências.** Uma revisão editorial exige nova exportação do site. O [teste local](../../scripts/checks/check-references.mjs) confere correspondência entre arquivos. A consulta externa é opcional e separada da integração contínua. Se a manutenção manual começar a gerar divergências frequentes, considerar geração das duas bibliografias a partir de metadados completos.
