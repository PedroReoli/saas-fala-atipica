# Contrato local da API v1

[Documentação](../README.md) / [API e integração](README.md)

<details>
<summary>Nesta página</summary>

- [Swagger descartável](#swagger-descartável)
- [Equipe e termos comerciais](#equipe-e-termos-comerciais)
- [Gestão e atendimento](#gestão-e-atendimento)
- [Plano, patrocínio e privacidade](#plano-patrocínio-e-privacidade)
- [Acesso com acompanhamento profissional](#acesso-com-acompanhamento-profissional)
- [Uma rodada de ponta a ponta por HTTP](#uma-rodada-de-ponta-a-ponta-por-http)
- [Contratos executáveis](#contratos-executáveis)
- [Instituições](#instituições)
- [Encerramento de vínculo](#encerramento-de-vínculo)

</details>

[Laboratório integrado](../operations/laboratorio.md) · [Mudanças de contrato](compatibilidade.md) · [Controle operacional](../admin/central.md) · [Dados e privacidade](../privacy/data.md)

O contrato com licenças profissionais registra **146 operações em 106 caminhos** e 41 migrações. O [contrato do Admin](../../Apps/api/ADMIN.md) descreve sessões, contas, licenças e auditoria. Consulte também [direitos e limites do atendimento](../admin/expansao.md).

[Instalação](../operations/operations.md) · [Migração das 42 operações](migration.md) · [Dados](../privacy/data.md) · [Eventos](events.md)

Com o servidor em desenvolvimento, abra [Swagger UI](http://127.0.0.1:3001/api/docs/) ou [OpenAPI 3.1](http://127.0.0.1:3001/api/docs.json). Ajuste a porta se necessário. Health responde em `GET /api/health`. Acesso à documentação e diagnóstico apenas em ambiente local. No [modo persistente](../release/producao.md) o Swagger é desativado, a origem do painel é exclusiva e o acesso administrativo exige MFA.

## Swagger descartável

Na raiz, com as dependências da API instaladas, execute em um terminal de desenvolvimento local.

```bash
NODE_ENV=development npm --prefix Apps/api run sandbox
```

Abra o [Sandbox local](http://127.0.0.1:3011/api/docs/) no endereço indicado no terminal. O Swagger comum na porta 3001 usa o banco da API que o serve. Para simular, use exclusivamente a interface identificada como **Sandbox · em memória**. Não é necessário iniciar a API comum, criar banco, configurar .env ou adicionar parâmetros às operações.

1. Escolha **Profissional 1** e clique em **Usar perfil**. O painel faz login com credenciais sintéticas e preenche a autorização Bearer.
2. Em **POST /api/v1/children**, selecione **Try it out** e **Execute**. Consulte **GET /api/v1/children** para ver a alteração.
3. Troque para **Profissional 2** e repita a consulta. O cadastro pertence ao primeiro profissional. O responsável recebe 403 ao tentar cadastrar. **Remover autorização** limpa o Bearer do Swagger. Para revogar uma sessão individual, execute a operação de logout com o perfil ativo.
4. **Zerar dados** recria os dois cenários, as contas e o Admin e invalida todas as sessões da instância. Atualize as demais abas para remover resultados que já estavam na tela. A redefinição não prorroga o tempo. Ctrl+C encerra o processo antes do prazo de uma hora.

O [executável](../../Apps/api/sandbox/start.js) usa SQLite em memória com as mesmas migrações, contratos REST e regras de autorização da API. Banco, auditoria e sessões são descartáveis. O terminal ainda emite metadados de requisições. O navegador pode exibir respostas e tokens até a aba ser fechada. Use somente dados fictícios em máquina privada. Qualquer usuário local com acesso à porta consegue usar os perfis de demonstração. Não publique a porta nem encaminhe o tráfego por proxy.

As abas da mesma instância compartilham o estado. Para manter cenários independentes, inicie outra instância com `SANDBOX_PORT=3012` antes do comando. Os controles temporários ficam fora do contrato v1. As respostas incluem `X-Fala-Environment: sandbox`. Este modo não expõe Socket.IO, não usa OAuth externo, não exige o segundo fator de produção e recusa iniciar com NODE_ENV de produção. O pacote de servidor e a imagem Docker não incluem o diretório de simulação.

## Equipe e termos comerciais

A versão atual inclui [unidades e capacidade](../product/unidades.md), [condições por vigência](../admin/pro-plans.md), [objetivos simultâneos](../product/objetivos.md) e [conversas autorizadas](../product/conversas.md). Os contratos anteriores de plano de cuidado acessam a primeira posição.

## Gestão e atendimento

As rotas usam o prefixo /api/v1 e as sessões de cada perfil. Exemplos, parâmetros e erros ficam no contrato gerado.

- POST /admin/accounts/:id/authenticator emite ou troca a chave de profissional ou gestor, exige código novo e confirmação de identidade. Veja [MFA](../privacy/mfa.md).
- GET /admin/operations retorna mensalidades vigentes em centavos, vencimentos em 30 dias, baixas manuais do mês UTC, atrasos, fila de privacidade com sete dias ou mais e recusas de login em 24 horas. A conversão contabiliza profissionais com pelo menos uma aprovação entre todos os solicitantes. A perda de licenças PRO compara a coorte vigente na abertura do mês UTC com a vigência atual e inclui gratuidades. Reativações recuperam a licença. A [migração 021](../../Apps/api/migrations/021-license-history.sql) registra alterações de vigência na mesma transação. O primeiro mês parcial não produz percentual. Bloqueio da conta por segurança não cancela o contrato. O corte de sete dias é um indicador operacional. O p95 usa o posto mais próximo nas últimas mil respostas do processo, sem health. O reinício zera a janela.
- GET /organizations/:orgId/overview limita a gestão à própria organização. POST /organizations/:orgId/groups/import cria de um a 25 grupos ou turmas na mesma transação. Um conflito reverte todo o lote. Nenhuma matrícula é criada.
- POST /privacy/record exige confirm igual a true. Retorna cadastro da própria conta adulta, até dez logins e dez protocolos recentes. O extrato não inclui prontuários, credenciais ou contas de terceiros.
- GET e POST /children/:childId/settings-pin consultam e configuram a trava. Apenas o responsável vinculado altera o PIN, com seis algarismos ou null para remover. POST /children/:childId/settings-pin/verify valida o PIN na sessão Kids sem elevar permissões. Consulte [limites](../product/avatar.md).
- GET e POST /pro/support, GET /admin/support e PATCH /admin/support/:id controlam [protocolos](../product/acompanhamento.md) por assunto, com identificador idempotente na abertura e versão na análise. Sem envio de mensagens externas.

## Plano, patrocínio e privacidade

As rotas abaixo usam o prefixo /api/v1. A [gestão das faturas PRO](../../Apps/api/ADMIN.md) registra vencimento e baixa manual. A [troca de profissional](../privacy/data.md) exige autorização de um responsável vinculado e aceite pelo destinatário licenciado.

- GET e POST em /children/:childId/care-plan consultam e alteram o [plano](../../Apps/api/src/care/care-plan.js). Quem escreve é o profissional autor, com versão obrigatória. GET /children/:childId/recommendations entrega ao Kids apenas os IDs únicos de jogos sugeridos.
- GET e POST em /admin/sponsorships listam e publicam os [boletins](../../Apps/api/src/commerce/sponsorship.js). PATCH /admin/sponsorships/:id corrige, republica ou retira com versão. GET /sponsorships entrega apenas os itens publicados para o gestor autenticado. Não há seleção de destinatário pelo leitor.
- GET /privacy/summary e POST /privacy/logout-others permitem a adultos verificar a própria conta e encerrar as demais sessões com confirmação. A sessão atual permanece ativa. GET /admin/privacy-audit fornece indicadores e eventos com chave de paginação before e filtros group e correlation. Consulte o [escopo da auditoria](../privacy/auditoria.md).

## Acesso com acompanhamento profissional

1. O Admin cria a conta de produto com papel pro. A pessoa entra e usa GET e POST em `/api/v1/pro/license` para consultar e solicitar a licença. O POST aceita objeto vazio. Nova solicitação só muda os estados none ou expired para pending. O retorno inclui proId, name, email, status, expiresAt, version, verification, checkedAt, monthlyCents e overdueCents. Veja [aprovação e suspensão](../../Apps/api/ADMIN.md).
2. Somente um profissional com licença ativa pode cadastrar a criança por `POST /api/v1/children`. O profissional convida um responsável já cadastrado, que aceita em `POST /api/v1/invitations/accept`. O responsável pode então convidar o perfil infantil, outro responsável e profissionais adicionais. A instituição é opcional e sua participação não atribui vínculos clínicos.
3. A criança pode ter até cinco profissionais vinculados, incluindo o primeiro. O limite considera vínculos não revogados, mesmo se a licença expirar, evitando exceder cinco na renovação. No aceite, a API exige licença ativa do profissional convidado e verifica a capacidade na mesma transação de escrita. A sexta entrada recebe 409 TEAM_FULL sem consumir o convite. O responsável pode revogar um vínculo antes de tentar novamente.
4. A sessão continua permitindo consultar a própria conta, encerrar a sessão e, para adultos, solicitar atendimento de privacidade. Sem um profissional licenciado ativo na equipe, a listagem familiar omite a criança, o detalhe devolve 404 e o servidor deixa de enviar eventos de atividade desse perfil. O Kids exige também um responsável vinculado e desbloqueado. Um profissional sem licença ativa não acessa os dados clínicos mesmo se outro profissional tiver licença. A saída do próprio vínculo continua disponível, respeitada a regra LAST_PRO.

A mudança restringe o antigo POST de criança pelo tutor e pode retornar 403 a clientes anteriores. Atualize Kids, Tutors, PRO e Admin em conjunto. A licença controla o acesso no servidor. A instalação do app e dados que um aparelho já recebeu exigem controles próprios. No seed sintético os dois profissionais recebem licenças de teste.

## Uma rodada de ponta a ponta por HTTP

1. Inicialize a base e carregue a demonstração pelo [menu](../operations/operations.md). No Swagger, use `POST /api/v1/login` com o e-mail `kid-1@example.invalid` e a senha local escolhida para o seed. O sufixo 2 identifica a outra família. Use os prefixos tutor, pro ou manager para os demais papéis.
2. Use o token de data.token no botão Authorize. As operações usam `Authorization: Bearer <token>`, sem cookie de sessão. Consulte `GET /api/v1/children` para encontrar a criança. O gestor não recebe esta permissão.
3. Envie o exemplo de `POST /api/v1/children/child-1/attempts`. Guarde requestId na primeira tentativa. O reenvio com o mesmo conteúdo devolve a mesma rodada. Se alterar o conteúdo sem mudar a chave, a resposta é 409. Um novo jogo requer um novo UUID. O servidor calcula a porcentagem a partir dos acertos e erros.
4. Faça logout por POST, autentique tutor-1 e depois pro-1 e consulte `GET /api/v1/children/child-1/attempts`. Confira o mesmo identificador. A média vazia é null. Uma conta da outra família recebe 404.
5. Use `POST /api/v1/logout` antes de sair. Remover a autorização na interface Swagger apenas descarta a cópia do navegador.

## Contratos executáveis

Os registros em [acesso](../../Apps/api/src/identity/access.js), [atividades](../../Apps/api/src/care/activity.js) e [atendimento](../../Apps/api/src/care/clinical.js) alimentam o [roteador](../../Apps/api/src/core/http.js) e o [gerador OpenAPI](../../Apps/api/config/swagger.js). As operações de negócio retornam 200 com `data` ou um erro com `error.code`, `error.message` e `requestId`. O cabeçalho X-Request-Id permite localizar a operação sem registrar o texto enviado.

A sessão dura oito horas. Login limitado por conta e IP. Envie JSON de até 32 KiB e somente campos declarados. Listas têm paginação descrita por operação. Edições de atendimento exigem a versão atual. Em 409, mantenha o rascunho e recarregue a versão salva. Um relatório por sessão concluída. Corrigir o conteúdo retira a liberação anterior. Uma nota privada nunca integra o resumo automaticamente.

Use `npm --prefix Apps/api test` para comparar Express, schemas, exemplos e respostas em base isolada. Os roteadores de demonstração deixaram de ser montados. Não há upload, entrega de anexo ou exportação individual pela API nesta etapa.

## Instituições

[Gestão](../../Apps/api/src/institution/institution.js) concentra as rotas de organizações, equipe, turmas, prévia e aceite de convites e matrículas. [Relatório coletivo](../../Apps/api/src/institution/collective.js) aceita somente mês UTC encerrado. Consulte no Swagger os corpos por papel. Recurso de outra instituição retorna 404. A sessão de gestor não permite consultar notas, histórico individual ou lista de crianças. Confira as restrições de [agregação](../privacy/data.md).

## Encerramento de vínculo

Ao revogar o vínculo profissional, a [migração 006](../../Apps/api/migrations/006-link-closure.sql) e seu gatilho liberam horários planejados, incrementam a versão e preservam o histórico dos demais atendimentos. O profissional recebe 409 LAST_PRO se tentar sair sem outro adulto vinculado. Deve aguardar o aceite de outro adulto. O responsável mantém a opção de sair por vontade própria. Uma saída assim pode deixar um perfil sem adulto e exige política de recuperação antes do piloto.

A auditoria diferencia o alvo do escopo em remoções e identifica ações de relatório. O momento de revogação conserva milissegundos para o recorte das matrículas.
