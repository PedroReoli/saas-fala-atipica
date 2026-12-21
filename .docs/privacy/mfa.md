# Autenticador do Pro e da Instituição

[Documentação](../README.md) / [Privacidade e segurança](README.md)

A migração 018 invalida as sessões de profissionais e gestores. Faça uma cópia verificada antes de migrar. A API persistente exige `FALA_MFA_KEY`, uma chave de 32 bytes aleatórios em base64url sem preenchimento, exclusiva e fora do Git e das imagens. Separe sua custódia da cópia do banco. O Admin usa o próprio [autenticador e fluxo de recuperação](../../Apps/api/ADMIN.md).

## Primeiro acesso ou perda do aparelho

1. Confirme a identidade do titular por canal privado. Em caso de perda, bloqueie imediatamente a conta. Se a senha também estiver comprometida, substitua-a antes de habilitar o acesso. Planeje o desbloqueio junto à emissão do novo fator.
2. Em **Admin → Contas**, encontre a conta ativa de profissional ou gestor. Selecione **Autenticador**, confirme a conferência de identidade e informe um novo código do administrador. Aguarde o próximo intervalo se acabou de entrar. Há um limite de cinco tentativas por minuto por administrador.
3. A chave aparece apenas na resposta de emissão. O painel a oculta em 90 segundos. Transmita-a diretamente ao titular em canal privado separado da senha. Oriente o cadastro manual por tempo, SHA-1, seis dígitos, 30 segundos. Feche o diálogo. Nunca registre a chave em chamado, captura, log ou conversa de grupo. Uma resposta perdida exige nova emissão.
4. No Pro ou na Instituição, informe e-mail, senha e código de seis dígitos. Mantenha os relógios sincronizados. Cada intervalo pode autenticar uma única sessão por conta. Um profissional que usar dois aplicativos aguarda o próximo código. O painel distingue autenticação pendente, chave emitida e confirmação após o primeiro login bem-sucedido.
5. Em **Sessões**, confira a quantidade de acessos e o vencimento da sessão atual. É possível encerrar os demais. A revogação desautoriza requisições e desconecta sockets. Dados offline previamente copiados podem permanecer nos aparelhos.

## Controles e limites

A emissão e a troca encerram as sessões do destinatário na transação da auditoria. Apenas o administrador vê a chave no momento da emissão. Essa entrega manual exige confiança no operador. O banco guarda o segredo sob AES-256-GCM com identificador da conta autenticado. O servidor registra operação, conta, correlação e resultado sem senha, código ou chave. A marca `login.mfa.invalid` complementa a recusa HTTP de mesmo identificador. A resposta ao solicitante é genérica.

A restauração pelo utilitário do projeto remove os autenticadores desses dois perfis para evitar reativar uma chave substituída após a cópia. Reconfirme a identidade e emita novas chaves antes de liberar os acessos. A perda ou troca de `FALA_MFA_KEY` também exige reprovisionamento. Não há recodificação automática com outra chave. Em caso de suspeita de vazamento, isole o serviço, revogue sessões e siga o plano de incidente.

O login sintético sem chaves continua disponível fora de produção. Para ensaiar a emissão, inicialize o Admin com TOTP e configure também a chave da equipe no servidor desde o início. Separar sempre o ambiente de demonstração e o banco real.
