# Custódia dupla da recuperação do Admin

[Documentação](../README.md) / [Privacidade e segurança](README.md)

A [migração 033](../../Apps/api/migrations/033-custody.sql) não ativa a política por conta própria. Antes da adesão permanece a [recuperação original](../../Apps/api/ADMIN.md). Depois da adesão, toda troca pelo utilitário de recuperação exige as duas assinaturas, senha nova, autenticador novo e código válido. Este controle não protege contra o operador que consegue substituir o próprio código ou editar o banco fora da aplicação.

## Preparação e adesão

Antes de aderir, ensaie em cópia isolada e documente as duas pessoas, a validação de identidade e a substituição futura das chaves. A aplicação não permite trocar as chaves cadastradas nem remover a exigência. A perda definitiva de uma chave impede este processo de recuperação. Preserve cópias de segurança de cada chave em custódias separadas.

Cada custodiante usa seu próprio equipamento privado, em pasta protegida e fora do projeto. Exemplo com OpenSSL 3 em ambiente Linux. Cada pessoa cria o próprio par e fornece somente o arquivo público. Escolha uma frase secreta diferente para cada chave.

```bash
umask 077
openssl genpkey -algorithm ED25519 -aes-256-cbc -out privada.pem
openssl pkey -in privada.pem -pubout -out publica.pem
```

O operador confere os dois arquivos públicos por canal independente. Em uma manutenção autorizada, com serviço parado e cópia verificada, use a pasta da API. Configure o ambiente e a conta como no guia do Admin, desta vez com a senha **atual**, segredo TOTP **atual** e um código atual ainda não usado. Injete em FALA_CUSTODY_PUBLIC_A e FALA_CUSTODY_PUBLIC_B os dois conteúdos PEM públicos completos. Execute `node src/core/admin-recover.js --enroll-custody`. As chaves devem ser Ed25519 distintas. A operação é única e auditada.

## Recuperação após adesão

1. Siga os passos de identificação, suspensão, backup e preparação da nova senha, novo autenticador e eventual vínculo Google do guia do Admin. No diretório da API, com permissões privadas, execute `node src/core/admin-recover.js --request > pedido.json`. Preserve o arquivo exatamente como gerado. A emissão invalida o pedido anterior e vale 15 minutos. Não use npm para redirecionar essa saída.
2. Cada custodiante confere a operação, a conta, o identificador, as impressões digitais, o prazo e a autorização por canal independente. O pedido não contém senha nem a chave privada. Cada pessoa assina localmente os mesmos bytes, em equipamento próprio.

```bash
openssl pkeyutl -sign -rawin -inkey privada.pem -in pedido.json -out aprovacao.bin
openssl base64 -A -in aprovacao.bin -out aprovacao.txt
```

3. Injete as duas aprovações Base64 em FALA_CUSTODY_SIGNATURE_A e FALA_CUSTODY_SIGNATURE_B na ordem cadastrada. Preserve as credenciais propostas, informe um código TOTP novo e execute `node src/core/admin-recover.js --confirm`. A autorização é consumida na mesma transação da troca. Remova as variáveis temporárias, atualize a chave operacional do serviço e conclua o roteiro do Admin.
4. Confira os eventos admin.custody.requested, admin.custody.approved e admin.recovered. Uma restauração pela rotina oficial limpa o pedido pendente. O cadastro de chaves corresponde à data da cópia. Confira a política antes de liberar o acesso recuperado.

O pedido vencido deixa de autorizar a operação, mas seu resumo de senha e desafio permanecem até a substituição, conclusão ou restauração. Mantenha esse material e as aprovações sob controle. O utilitário não pede serviços externos nem envia mensagens.
