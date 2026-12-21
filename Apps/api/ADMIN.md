# Administração local do FalaAtípica

[Abrir a interface web](../Admin/README.md) · [Procedimento de privacidade](../../.docs/admin/expansao.md#como-atender-um-pedido)

Para tutor, pro e manager, GET e POST em `/api/v1/privacy` consultam e abrem protocolos da própria conta. O POST recebe kind access, correct, remove ou revoke. O retorno usa received, review e answered. Um pedido em aberto do mesmo tipo é reutilizado.

Em homologação, use dados sintéticos e mantenha a API em 127.0.0.1. O painel gerencia contas do produto, licenças profissionais e contratos institucionais. A credencial administrativa não abre prontuários, jogos, agenda ou canais de atividade.

## Primeiro acesso

1. Na raiz, instale as dependências com `npm --prefix Apps/api ci --include=dev`. Inicialize uma base de desenvolvimento conforme o [guia local](../../.docs/operations/operations.md). A carga de demonstração é opcional. Faça a cópia antes de atualizar uma base existente.
2. No ambiente do processo de inicialização, defina `NODE_ENV=development`, `FALA_ADMIN_EMAIL` com um endereço sintético exclusivo e `FALA_ADMIN_PASSWORD` com uma senha aleatória de 12 a 256 caracteres. Para o vínculo Google opcional, inclua o identificador verificado `FALA_ADMIN_GOOGLE_SUB`. O comando usa variáveis do processo, sem ler arquivos de configuração.
3. Execute `npm --prefix Apps/api run admin:init`. O comando exige a base local existente, aplica as migrações pendentes e cria uma única conta. Repetir o comando preserva a conta original. Não há cadastro público de administrador, promoção de conta nem redefinição remota.
4. Remova as variáveis de inicialização da sessão. Inicie a API com `npm run ops -- start api`. O servidor só precisa da configuração permanente descrita abaixo. Confira o contrato em [Swagger local](http://127.0.0.1:3001/api/docs/), ajustando a porta se necessário.

Para testes em memória, importe `bootstrapAdmin` de [admin-auth.js](src/core/admin-auth.js) e chame `await bootstrapAdmin(db, { email, password, name, googleSub })`. Os dois últimos campos são opcionais. Nenhuma conta administrativa é criada pela carga de demonstração.

## Configuração do servidor

| Variável | Comportamento |
| --- | --- |
| FALA_MFA_KEY | Chave exclusiva para [autenticadores da equipe](../../.docs/privacy/mfa.md), obrigatória em produção. |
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
| POST /accounts/:id/authenticator | Requer `verified: true` e `otp` novo do administrador. Emite ou substitui a chave de profissional ou gestor ativo, devolve `id` e `secret` uma única vez. A listagem informa `authenticator` entre pending, issued e confirmed quando aplicável. |
| PATCH /accounts/:id | Recebe `blocked` booleano. Bloqueio exclui as sessões da conta e desconecta os sockets ativos. Desbloquear exige novo login. O histórico dos vínculos permanece. |
| GET /pro-licenses | Lista os pedidos individuais, pendentes primeiro, com limit e offset. O estado expired é calculado pelo servidor. |
| PUT /pro-licenses/:proId | Exige [pedido do titular](../../.docs/api/api.md) e version lida. Ao aprovar, reativar ou renovar, envie status active, expiresAt UTC futuro, verification (registry para consulta de registro ou education para formação sem conselho aplicável) e monthlyCents de 0 a 999999999, em centavos de real. Zero indica isenção. Para suspender envie status suspended e expiresAt nulo. Um pedido inexistente devolve 404 e uma versão desatualizada devolve 409. A decisão registra o administrador e o profissional na auditoria. |
| GET e POST /pro-licenses/:proId/invoices | A leitura usa limit de 1 a 50 e offset. Para emitir, envie version da assinatura ativa e due no formato AAAA-MM-DD. Um lançamento não cancelado por mês de vencimento na vigência. O servidor conserva o valor contratado naquela versão. |
| PATCH /pro-licenses/:proId/invoices/:invoiceId | Ação em action, paid para baixa integral ou void para cancelar em aberto. Repetição ou outro titular devolve 409. |
| GET /licenses | Mostra todas as organizações. Uma organização sem contrato aparece com estado none, plano básico padrão, valor zero, validade nula e versão zero. |
| PATCH /licenses/:orgId | Recebe `plan` basic, plus ou enterprise, `status` active ou suspended, `monthlyCents` de 0 a 100000000, `expiresAt` UTC e `version`. Use versão zero para criar e a versão lida para alterar. Conflitos retornam 409. |
| GET /dashboard | Contas, bloqueios, organizações e licenças ativas e vencidas. O total mensal em centavos de real considera apenas licenças institucionais ativas vigentes. Aprovar um profissional não processa pagamento nem lança receita. |
| GET /privacy e PATCH /privacy/:id | Fila de protocolos e avanço por action review ou answered, nesta ordem. Confirmar a resposta externa antes de encerrar. |
| GET /audit | Ordem decrescente. Para continuar, use `beforeId` igual ao último identificador lido e `offset=0`. O total considera somente registros anteriores ao cursor. |

Para contratos institucionais, o vencimento prevalece sobre o estado armazenado e aparece como expired. Por padrão o contrato é informativo. Com FALA_REQUIRE_LICENSE=1 no servidor, criar grupos, emitir convites institucionais ou aceitá-los exige licença ativa e vigente da organização. A leitura, o encerramento de vínculos, a saída da equipe e o acesso clínico permanecem independentes do plano. A checagem acontece dentro da transação e não consome o convite quando o contrato impede o aceite. A equipe pode testar a renovação e repetir o aceite enquanto o código estiver válido. Não há cobrança ou emissão de faturas institucionais.

## Assinatura individual

A migração 014 suspende licenças ativas legadas até conferência. Antes de adotar, revisar como preservar o acompanhamento e não migrar sem janela autorizada. Cada aprovação salva a versão, o método declarado pelo administrador, seu identificador, instante da conferência, mensalidade e validade. A declaração registra uma checagem humana. O serviço não consulta conselhos nem recebe imagens, anexos ou números de documentos. Definir critérios e prazos de retenção antes de dados reais.

O titular vê suas faturas em GET /api/v1/pro/invoices inclusive após expiração e pode solicitar renovação em seu painel. A emissão é manual e valores em atraso são calculados pela data UTC sem suspensão automática. Faturas pagas permanecem conciliadas na versão original. Cancelamento de uma fatura em aberto libera a competência. A baixa e o cancelamento são finais. Não há gateway, estorno, nota fiscal ou conciliação bancária automática. Em resposta perdida, recarregue a listagem antes de tentar outra operação.

## Sessões, auditoria e recuperação

O login administrativo retorna `token`, `expiresAt` e `user`. O servidor usa [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback) com HS256, emissor e audiência fixos, expiração de 15 minutos e identificador aleatório. Cada operação confirma a sessão ativa no banco. As contas de produto mantêm os tokens opacos anteriores. Restaurar um backup em outra base remove os dois tipos de sessão.

O login Google segue a [validação oficial de ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). A biblioteca verifica a assinatura com certificados do Google. A API também confere emissor, audiência, expiração, e-mail verificado e correspondência do par identificador Google e e-mail previamente cadastrado. O servidor guarda o resumo do token trocado para recusar reuso até a expiração. A integração recebe JSON do callback da interface, sem cookies de sessão e sem redirecionamento de formulário. A validação real exige configuração externa e acesso aos certificados.

A auditoria HTTP guarda a operação, o ator e referências internas, sem senhas, códigos, tokens ou texto clínico. O painel projeta somente identificador do evento, identificador do ator quando conhecido, ação, horário UTC e identificador de correlação HTTP. Eventos antigos ou internos podem não ter correlação. Recusas 401, 403 e 404 nas rotas registradas entram na auditoria sem identificadores dos recursos solicitados. Os logs HTTP usam o padrão da rota. Socket.IO revalida a sessão e o vínculo antes de emitir um aviso de atividade, registra a entrega e recusa a administração.

## Verificação local

Execute `node --test Apps/api/test/admin.test.js` na raiz ou `npm --prefix Apps/api test` para a suíte. O teste Google usa chaves sintéticas e substitui apenas a consulta aos certificados. A biblioteca realiza a validação da assinatura localmente. Antes de qualquer piloto, a operação deve validar credenciais reais em ambiente autorizado, revogação da identidade administrativa, recuperação de acesso, retenção da auditoria e política comercial.

## Retenção e limites da restauração

A migração 010 impede alterar, apagar ou substituir eventos de auditoria por comandos comuns do SQLite. Esses controles não protegem contra quem administra o arquivo e pode remover os gatilhos. A trilha contém referências internas potencialmente identificáveis. Antes de receber dados pessoais, definir finalidade, prazo de retenção e descarte autorizado também das cópias, com revisão de privacidade e LGPD. Esta versão não executa expurgo automático.

Uma cópia restaurada pode não conhecer uma troca Google realizada depois do backup. Por isso a recuperação invalida todos os ID tokens emitidos até o segundo da restauração, inclusive. Solicite uma nova autenticação Google após esse instante. Bases antigas 008 e 009 com conta administrativa aplicam a mesma barreira ao receber a migração 010. Confira o relógio local. O procedimento não reconcilia mudanças de senha, bloqueios ou vínculos feitos depois da cópia. Mantenha o acesso suspenso até revisar essas alterações.

## Segundo fator e recuperação administrativa

A migração 012 vincula a conta administrativa única ao resumo da chave do autenticador. Defina FALA_ADMIN_TOTP_SECRET na criação da conta e na API. Use 20 bytes aleatórios gerados em cofre e representados em 32 caracteres Base32 maiúsculos de A a Z e de 2 a 7, sem espaços ou preenchimento. Provisione o aplicativo autenticador por canal seguro separado. Nunca inclua essa chave em VITE, linha de comando, logs ou arquivo versionado. A criação em NODE_ENV=production exige o segredo e usa o banco indicado por FALA_DB_PATH. O exemplo de desenvolvimento sem fator serve somente para testes sintéticos.

A API usa [OTPAuth](https://github.com/hectorm/otpauth) com TOTP, SHA-1, seis dígitos, período de 30 segundos e somente o intervalo atual. Mantenha relógios sincronizados. Envie o campo otp como texto junto das credenciais no POST /login ou /google do Admin. O mesmo intervalo só pode ser usado uma vez entre os dois métodos. Confira a [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238#section-5.2). A retirada de uma chave vinculada ou sua troca direta impede autenticação e uso de sessões. TOTP permanece suscetível a phishing. Avalie autenticação resistente a phishing antes do uso com dados reais.

### Vincular um autenticador a uma conta existente, substituir ou recuperar
Se houver [custódia dupla](../../.docs/privacy/custodia.md), emita o pedido e reúna as duas aprovações antes do passo 3.

1. Exija verificação independente de identidade e autorização operacional. Restrinja o acesso ao host e registre o responsável fora da aplicação. O acesso de escrita ao banco e ao processo é privilegiado. A conta do painel não executa esse comando. Consulte o [guia da OWASP sobre substituição de fatores](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html#changing-mfa-factors).
2. Suspenda a API e faça uma cópia verificada. Injete no processo local NODE_ENV, FALA_DB_PATH quando em produção, FALA_ADMIN_EMAIL da conta existente, nova FALA_ADMIN_PASSWORD e nova FALA_ADMIN_TOTP_SECRET. Inclua FALA_ADMIN_GOOGLE_SUB previamente verificado para manter ou renovar o vínculo. Omitir essa variável desativa o vínculo Google.
3. Configure o novo autenticador. Injete em FALA_ADMIN_TOTP_CODE o código recém-gerado e execute na raiz `npm --prefix Apps/api run admin:recover -- --confirm`. Na pasta da distribuição da API use `node src/core/admin-recover.js --confirm`. O comando exige chave diferente da atual e troca de senha. Falhas de verificação preservam as credenciais. A alteração revoga as sessões administrativas, invalida ID tokens Google emitidos até o segundo da troca, consome o código e registra admin.recovered.
4. Remova as variáveis temporárias, configure a nova chave no serviço e reinicie. Aguarde o próximo código, autentique novamente e confira a auditoria. Se o autenticador estiver indisponível, conserve o acesso suspenso e repita a recuperação com outra chave sob autorização. Restaurar a base exige revisão dos vínculos e das rotações posteriores ao backup. O passo TOTP em curso na recuperação da cópia também é invalidado.
