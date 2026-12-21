# Painel administrativo

[Aplicativos](../README.md) · [Documentação](../../.docs/README.md) · [Scripts](../../scripts/README.md)

[Veja a tela de licenças com dados sintéticos](../../.SPRINTS/evidencias/expansao/admin.png). Aplicação web separada para a equipe de operação. Use uma base de desenvolvimento com dados fictícios. A conta do painel é independente dos quatro perfis do produto.

## Abrir o painel

1. Instale os pacotes e inicialize a base pelo [menu](../../.docs/operations/operations.md). Siga o [primeiro acesso](../api/ADMIN.md) para criar a conta administrativa no servidor. Esse passo inicial é feito no terminal. As operações cotidianas abaixo são feitas pelo navegador.
2. Na raiz, abra dois terminais. Execute `npm run ops -- start api` em um e `npm run ops -- start Admin` no outro. Se a porta 3001 já estiver ocupada, defina a mesma PORT livre nos dois terminais antes de iniciar cada processo.
3. Abra [Admin local](http://127.0.0.1:5175) e entre com e-mail e senha. Encerre a sessão ao terminar. O token fica em memória e expira em 15 minutos. Recarregar exige entrar novamente.

Quando o segundo fator estiver habilitado, informe os seis dígitos do autenticador antes de entrar por senha ou pelo botão Google. Se o intervalo já foi usado, aguarde um novo código. Consulte [provisionamento e recuperação](../api/ADMIN.md#segundo-fator-e-recuperação-administrativa).

Para habilitar o botão Google, cadastre a origem exata do painel no cliente web do provedor. Use o mesmo identificador público em VITE_GOOGLE_CLIENT_ID no painel e FALA_GOOGLE_CLIENT_ID no servidor. Vincule previamente FALA_ADMIN_GOOGLE_SUB e o e-mail verificado ao criar a conta. Nunca coloque a senha ou a chave de assinatura em variáveis VITE. A biblioteca externa é carregada após a escolha do usuário. A [verificação de identidade](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) ocorre no servidor. A homologação sintética não acessa contas reais.

## Rotina da equipe

- Confira o total mensal institucional separadamente. Em Profissionais, verifique a habilitação por canal privado e registre a mensalidade ao aprovar ou renovar a licença. Zero indica isenção. Não copie documentos para o painel.
- Em Faturas, indique o vencimento UTC na vigência da licença. O painel mostra valores em atraso. Só confirme a baixa após conciliar o valor integral. O pagamento é externo e a fatura interna não é documento fiscal.
- Crie uma conta de produto e confira o papel. Ela nasce sem vínculos. Bloquear encerra as sessões. Desbloquear exige novo login.
- Selecione uma instituição existente, plano, validade, situação e mensalidade. Em caso de conflito, recarregue antes de editar. A opção FALA_REQUIRE_LICENSE=1 na API exige contrato vigente para criar grupos, convidar e aceitar convites institucionais.
- Consulte os eventos de auditoria e use o identificador da requisição para cruzar com o log HTTP. O painel não permite editar a trilha.
- Abra os protocolos de privacidade e siga o [fluxo de atendimento](../../.docs/admin/expansao.md#como-atender-um-pedido). Nunca confirme uma resposta antes de enviá-la pelo canal verificado.

A administração não concede leitura clínica. A recuperação do administrador e a troca da identidade Google exigem acesso operacional ao servidor. Para validar, execute `npm --prefix Apps/Admin test` e siga a [verificação integrada](../../.docs/operations/operations.md#reproduzir-a-candidata-de-desenvolvimento).

## Patrocínios e auditoria

Em Patrocínios, indique o e-mail de uma conta de gestão autorizada e confirme projeto, trimestre e totais verificados. Use Editar para corrigir ou Retirar para interromper a leitura. A conta consulta o boletim em Institution, na opção Portal do patrocinador. Não vincule a conta a equipes ou turmas para liberar boletins.

Em Auditoria LGPD, filtre por categoria e identificador de requisição. Consulte a [cobertura dos registros](../../.docs/privacy/auditoria.md). A tela Privacidade continua sendo o local de tratamento dos protocolos.
