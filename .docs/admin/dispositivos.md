# Sessões e versões declaradas

[Documentação](../README.md) / [Administração e licenças](README.md)

Em **Admin → Dispositivos e versões**, consulte as sessões ativas de Kids, Tutors, PRO e Institution, 25 por página. O painel mostra o identificador da conta, o papel, os horários e a versão declarada no último login de cada sessão. O identificador público aleatório representa uma sessão. Um aparelho pode aparecer várias vezes. A lista não contém tokens, senhas, endereços IP, identificadores persistentes do equipamento nem sessões do próprio Admin.

**Reconhecer sessão** é uma marca operacional após verificação do titular. Vale por até uma hora, limitada à expiração da sessão. Retire a marca a qualquer momento. A marca não altera autorização, MFA, duração, tratamento de riscos ou direitos sobre dados. As datas exibidas representam a última consulta. Use **Atualizar acessos** para conferir novamente. **Encerrar acesso** revoga aquela sessão no servidor e solicita revalidação dos canais. Um aparelho desconectado pode conservar dados locais. A saída, a restauração e o encerramento da sessão eliminam a associação com a versão e a confiança.

## Contrato

POST /api/v1/login aceita opcionalmente client com app em kids, tutors, pro ou institution e release no formato numérico x.y.z. Clientes anteriores podem omitir client e aparecem sem versão. O valor é informado pelo cliente e não serve como prova de identidade, integridade ou atualização de instalações inativas.

GET /api/v1/admin/devices recebe offset. POST exige o id opaco da sessão, a version esperada e action recognize, forget ou revoke. Ações usam o JWT administrativo e são auditadas. A versão da marca evita sobrescrever decisões concorrentes. O [teste de administração](../../Apps/api/test/admin.test.js) inclui sessão legada, tentativa sem privilégios, expiração da marca e revogação seletiva.
