# Administração local do FalaAtípica

[Abrir a interface web](../Admin/README.md) · [Procedimento de privacidade](../../.docs/expansao.md#como-atender-um-pedido)

Para tutor, pro e manager, GET e POST em `/api/v1/privacy` consultam e abrem protocolos da própria conta. O POST recebe kind access, correct, remove ou revoke. O retorno usa received, review e answered. Um pedido em aberto do mesmo tipo é reutilizado.

Este módulo é de desenvolvimento. Use dados sintéticos e mantenha a API em 127.0.0.1. O painel gerencia contas do produto e contratos institucionais. A credencial administrativa não abre prontuários, jogos, agenda ou canais de atividade.

## Primeiro acesso

1. Na raiz, instale as dependências com `npm --prefix Apps/api ci --include=dev`. Inicialize uma base de desenvolvimento conforme o [guia local](../../.docs/operations.md). A carga de demonstração é opcional. Faça a cópia antes de atualizar uma base existente.
2. No ambiente do processo de inicialização, defina `NODE_ENV=development`, `FALA_ADMIN_EMAIL` com um endereço sintético exclusivo e `FALA_ADMIN_PASSWORD` com uma senha aleatória de 12 a 256 caracteres. Para o vínculo Google opcional, inclua o identificador verificado `FALA_ADMIN_GOOGLE_SUB`. O comando usa variáveis do processo, sem ler arquivos de configuração.
3. Execute `npm --prefix Apps/api run admin:init`. O comando exige a base local existente, aplica as migrações pendentes e cria uma única conta. Repetir o comando preserva a conta original. Não há cadastro público de administrador, promoção de conta nem redefinição remota.
4. Remova as variáveis de inicialização da sessão. Inicie a API com `npm run ops -- start api`. O servidor só precisa da configuração permanente descrita abaixo. Confira o contrato em [Swagger local](http://127.0.0.1:3001/api/docs/), ajustando a porta se necessário.

Para testes em memória, importe `bootstrapAdmin` de [admin-auth.js](src/core/admin-auth.js) e chame `await bootstrapAdmin(db, { email, password, name, googleSub })`. Os dois últimos campos são opcionais. Nenhuma conta administrativa é criada pela carga de demonstração.

## Configuração do servidor

| Variável | Comportamento |
| --- | --- |
| FALA_ADMIN_JWT_SECRET | Opcional. Use 32 bytes aleatórios em base64url sem preenchimento, com 43 caracteres. Sem a variável, cada instância gera uma chave efêmera e reiniciar encerra a validade dos JWT anteriores. |
| FALA_GOOGLE_CLIENT_ID | Opcional. ID do cliente web Google usado para conferir a audiência. Sem configuração, o login Google retorna 503. |
| FALA_CORS_ORIGINS | Opcional. Lista separada por vírgulas de origens HTTPS exatas, sem caminho, barra final, curingas ou credenciais. A mesma lista vale para HTTP e Socket.IO. O servidor continua em loopback. |

As origens de desenvolvimento em localhost e 127.0.0.1 usam 5173, 5174, 5175, 8081 e 8082. Uma origem permitida ainda exige autenticação nas rotas protegidas.

## Contrato HTTP

As rotas abaixo usam o prefixo `/api/v1/admin`, JSON e resposta de sucesso em `data`. O cliente guarda o token em memória e envia `Authorization: Bearer <token>`. As listagens aceitam `limit` de 1 a 100 e `offset` de 0 a 100000. Retornam `items`, `total`, `limit` e `offset`.

| Operação | Uso |
| --- | --- |
| POST /login | E-mail e senha em `email` e `password`. Até cinco tentativas por conta por minuto. |
| POST /google | Recebe `idToken` do callback JavaScript. Requer o vínculo administrativo anterior. |
| GET /me e POST /logout | Conferem a sessão e revogam o identificador do JWT, respectivamente. |
| GET /accounts e POST /accounts | Listam contas de produto e criam uma conta com nome, e-mail, senha e papel kid, tutor, pro ou manager. A conta nasce sem vínculos. |
| PATCH /accounts/:id | Recebe `blocked` booleano. Bloqueio exclui as sessões da conta e desconecta os sockets ativos. Desbloquear exige novo login. O histórico dos vínculos permanece. |
| GET /licenses | Mostra todas as organizações. Uma organização sem contrato aparece com estado none, plano básico padrão, valor zero, validade nula e versão zero. |
| PATCH /licenses/:orgId | Recebe `plan` basic, plus ou enterprise, `status` active ou suspended, `monthlyCents` de 0 a 100000000, `expiresAt` UTC e `version`. Use versão zero para criar e a versão lida para alterar. Conflitos retornam 409. |
| GET /dashboard | Contas, bloqueios, organizações e licenças ativas e vencidas. O total mensal em centavos de real considera apenas licenças ativas vigentes. |
| GET /privacy e PATCH /privacy/:id | Fila de protocolos e avanço por action review ou answered, nesta ordem. Confirmar a resposta externa antes de encerrar. |
| GET /audit | Ordem decrescente. Para continuar, use `beforeId` igual ao último identificador lido e `offset=0`. O total considera somente registros anteriores ao cursor. |

O vencimento prevalece sobre o estado armazenado e aparece como expired. Por padrão o contrato é informativo. Com FALA_REQUIRE_LICENSE=1 no servidor, criar grupos, emitir convites institucionais ou aceitá-los exige licença ativa e vigente da organização. A leitura, o encerramento de vínculos, a saída da equipe e o acesso clínico permanecem independentes do plano. A checagem acontece dentro da transação e não consome o convite quando o contrato impede o aceite. A equipe pode testar a renovação e repetir o aceite enquanto o código estiver válido. Não há cobrança ou emissão de faturas.

## Sessões, auditoria e recuperação

O login administrativo retorna `token`, `expiresAt` e `user`. O servidor usa [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback) com HS256, emissor e audiência fixos, expiração de 15 minutos e identificador aleatório. Cada operação confirma a sessão ativa no banco. As contas de produto mantêm os tokens opacos anteriores. Restaurar um backup em outra base remove os dois tipos de sessão.

O login Google segue a [validação oficial de ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). A biblioteca verifica a assinatura com certificados do Google. A API também confere emissor, audiência, expiração, e-mail verificado e correspondência do par identificador Google e e-mail previamente cadastrado. O servidor guarda o resumo do token trocado para recusar reuso até a expiração. A integração recebe JSON do callback da interface, sem cookies de sessão e sem redirecionamento de formulário. A validação real exige configuração externa e acesso aos certificados.

A auditoria HTTP guarda a operação, o ator e referências internas, sem senhas, códigos, tokens ou texto clínico. O painel projeta somente identificador do evento, identificador do ator quando conhecido, ação, horário UTC e identificador de correlação HTTP. Eventos antigos ou internos podem não ter correlação. Recusas 401, 403 e 404 nas rotas registradas entram na auditoria sem identificadores dos recursos solicitados. Os logs HTTP usam o padrão da rota. Socket.IO revalida a sessão e o vínculo antes de emitir um aviso de atividade, registra a entrega e recusa a administração.

## Verificação local

Execute `node --test Apps/api/test/admin.test.js` na raiz ou `npm --prefix Apps/api test` para a suíte. O teste Google usa chaves sintéticas e substitui apenas a consulta aos certificados. A biblioteca realiza a validação da assinatura localmente. Antes de qualquer piloto, a operação deve validar credenciais reais em ambiente autorizado, revogação da identidade administrativa, recuperação de acesso, retenção da auditoria e política comercial.

## Retenção e limites da restauração

A migração 010 impede alterar, apagar ou substituir eventos de auditoria por comandos comuns do SQLite. Esses controles não protegem contra quem administra o arquivo e pode remover os gatilhos. A trilha contém referências internas potencialmente identificáveis. Antes de receber dados pessoais, definir finalidade, prazo de retenção e descarte autorizado também das cópias, com revisão de privacidade e LGPD. Esta versão não executa expurgo automático.

Uma cópia restaurada pode não conhecer uma troca Google realizada depois do backup. Por isso a recuperação invalida todos os ID tokens emitidos até o segundo da restauração, inclusive. Solicite uma nova autenticação Google após esse instante. Bases antigas 008 e 009 com conta administrativa aplicam a mesma barreira ao receber a migração 010. Confira o relógio local. O procedimento não reconcilia mudanças de senha, bloqueios ou vínculos feitos depois da cópia. Mantenha o acesso suspenso até revisar essas alterações.
