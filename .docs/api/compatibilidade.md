# Compatibilidade das versões anteriores

[Documentação](../README.md) / [API e integração](README.md)

<details>
<summary>Nesta página</summary>

- [Prática profissional e leitores anteriores](#prática-profissional-e-leitores-anteriores)
- [Revisão local 036 · 21/12/2026](#revisão-local-036--21122026)
- [Referência histórica](#referência-histórica)
- [Ensaio de contrato](#ensaio-de-contrato)
- [Mudança de acesso na migração 013](#mudança-de-acesso-na-migração-013)
- [Migrações 014 a 017](#migrações-014-a-017)
- [Migrações de 21/12/2026](#migrações-de-21122026)
- [Ordem de atualização](#ordem-de-atualização)

</details>

## Prática profissional e leitores anteriores

Em 26/12/2026, o [ensaio em memória](../../Apps/api/test/compatibility.test.js) incorporou os formatos consumidos pelo Tutors e pelo PRO da revisão d36a489. O teste abre o canal com aviso confirmado, envia uma mensagem comum e os três [registros de coordenação](../product/studio.md#coordenação-da-dupla) e valida que a conversa antiga recebe os quatro textos sem campos adicionais. O fechamento pelo formato anterior impede a leitura de ambas as rotas. Sem aceitar o aviso, um pedido antigo de abertura recebe 400 com TERMS_REQUIRED e não cria canal.

A revisão 037 mantém o acesso por sessão com ou sem versão declarada do cliente. Clientes anteriores que leem a conversa veem o texto das atas, atividades e planos. A filtragem por categoria e os níveis profissionais dependem dos clientes atualizados. Atualize a API antes deles. O ensaio reproduz os leitores em código e não executa binários arquivados.

As revisões 038 a 040 acrescentam o [calendário particular](../product/familia.md), o [planejamento institucional](../product/recursos.md) e a [central de operações](../admin/central.md). Antes de liberar os clientes, confira o esquema 040 e valide as restrições de licença, incluindo a nova opção do Estúdio. O [teste de migração](../../Apps/api/test/command.test.js) preserva os três tipos de bloqueio anteriores. Versões recomendadas e avisos são informativos. Antes de restaurar uma cópia anterior, concilie também os registros da família e os controles administrativos.

## Revisão local 036 · 21/12/2026

Atualize o Tutors junto com a API. Abrir uma [conversa](../product/conversas.md) agora exige `termsVersion: "1"` no corpo. A abertura sem confirmação recebe 400. Encerrar continua possível sem esse campo. Canais anteriores podem não ter versão registrada. Não deduza consentimento retroativo.

As migrações 026 a 036 acrescentam atividades, dados privados da família, controles operacionais, recursos, acompanhamento, comercial, dispositivos, custódia, pseudonimização, permissões e observações. Reavalie acessos, compartilhamentos, autorizações de reserva e credenciais após restaurar uma cópia. Planeje [retorno de versão](../release/rollback.md) com banco compatível e reconciliação das escritas posteriores à cópia.

## Referência histórica

**20/12/2026 · Atualizar o Tutors antes de distribuir os cinco jogos novos.** O leitor da revisão e143462 reconhece somente os seis códigos originais. Uma única rodada de Casa das Rimas no histórico invalida a resposta inteira para esse leitor. O [leitor atual](../../Apps/Tutors/src/family/api.ts) reconhece os onze códigos. O Pro anterior aceita o novo valor como texto.

## Ensaio de contrato

Na raiz, com as dependências da API instaladas, execute `node --test Apps/api/test/compatibility.test.js`. O [teste](../../Apps/api/test/compatibility.test.js) encaminha mensagens HTTP em memória ao Express atual com SQLite descartável, sem conexão de rede. Os validadores reproduzem os campos consumidos por e143462. A referência veio de leitura estática dos fontes no Git. Nenhum aplicativo arquivado foi executado.

| Consumidor | Resultado verificado |
| --- | --- |
| Kids v1 | Login, vínculo único, seis jogos originais, recibo com os campos enviados e uma gravação por requestId. Reenvio idêntico devolve o mesmo recibo. Alterar o conteúdo da mesma chave retorna 409. Logout revoga o acesso. |
| Tutors v1 | Histórico vazio e seis rodadas antigas passam pelo leitor anterior. Com a sétima rodada de um novo jogo, a rejeição se concentra no campo game. |
| Pro v1 | O modelo da primeira página de atividades aceita o histórico com os dois catálogos. |
| Institution v1 | O login do gestor e o formato da organização continuam válidos. |
| Tentativas de gravação v1 | Sem sessão retorna 401. Responsável e profissional recebem 403. Enviar userId no corpo retorna 400. A contagem permanece em seis partidas. |
| MVP | As [42 operações anteriores](migration.md) retornam 404 em 84 tentativas, uma por operação sem credencial e outra com sessão profissional v1. O contador de alterações do SQLite permanece igual durante as tentativas. |

## Mudança de acesso na migração 013

Os ensaios anteriores não garantem a entrada de clientes antigos sem convite. Antes de uma atualização autorizada, testar uma cópia isolada, identificar equipes com mais de cinco vínculos e crianças sem profissional, reconciliar com os responsáveis e preparar a aprovação individual. A nova API nega cadastro pelo Tutors legado e não concede licenças retroativas. Distribuir Admin, PRO, Tutors e Kids compatíveis em conjunto com a API. Validar convite, expiração, suspensão e retomada antes de reabrir. Não aplicar em produção até existir um processo para famílias sem profissional disponível. Uma reversão requer o [plano de restauração](../operations/backup.md).

## Migrações 014 a 017

**A migração 014 suspende todas as licenças profissionais ativas anteriores.** Antes de qualquer adoção autorizada, planejar janela de manutenção, testar a restauração, preparar revisão de habilitação e condições comerciais de cada profissional e comunicar o impacto nas famílias. Ativar pelo novo Admin após a revisão, verificar acesso do responsável e da criança e só então reabrir. Nunca marcar habilitações automaticamente. A licença sintética do seed só vale em desenvolvimento.

A 015 introduz o plano, a 016 introduz a continuidade e a 017 introduz os boletins e índices de auditoria. Atualizar API e Admin antes dos demais clientes. O novo Kids interpreta 404 de recomendações como perda de vínculo. Clientes antigos não conhecem a recuperação de equipe nem as novas exigências comerciais. Ensaiar fila, expiração e substituição com o Tutors compatível.

## Migrações de 21/12/2026

Em uma instalação nova, o [instalador](../release/docker.md) aplica a sequência completa. A 018 revoga sessões PRO e de gestão e exige [autenticadores](../privacy/mfa.md) no serviço persistente. A 019 acrescenta a trava dos ajustes. A 020 cria o atendimento profissional. A 021 registra a vigência comercial a partir da instalação, sem reconstrução retroativa. Atualize os painéis de autenticação junto com a API. A restauração de uma cópia exige reemitir os fatores da equipe e redefinir os PINs existentes pelo Tutors. As pendências web cifradas exigem cliente compatível, mesma origem, mesmo navegador e perfil. Preserve o armazenamento até a confirmação.

A 022 cria [unidades](../product/unidades.md) sem distribuir automaticamente os profissionais. A 023 acrescenta [limites e condições comerciais](../admin/pro-plans.md) por vigência. A 024 preserva o objetivo atual na primeira posição e cria um [histórico](../product/objetivos.md). A 025 começa sem [conversas](../product/conversas.md) autorizadas. A restauração fecha todos os canais recuperados. Use a API atual antes de abrir as novas telas. Para voltar de versão, preserve o banco atual e ensaie a recuperação em cópia com a revisão correspondente.

## Ordem de atualização

1. Identifique as versões instaladas e confira as filas pendentes por perfil. Preserve o armazenamento local e a origem da API. Se houver clientes MVP, interrompa a atualização desse grupo e faça a transição de identidade e vínculos separadamente. As rotas antigas permanecem desativadas.
2. Antes de atualizar o Kids, disponibilize a API compatível e o Tutors que aceita onze jogos. Confira em dispositivo de teste a consulta de um histórico misto, a troca de criança e a ausência de conteúdo de outro perfil. Onde não for possível confirmar a versão familiar, adie a distribuição dos jogos novos.
3. Atualize o Kids, confira o recibo de uma rodada antiga pendente e só então inicie um jogo novo. Compare os totais com a visão do profissional. Se ocorrer falha, suspenda a distribuição e preserve a fila. Após receber novos códigos, mantenha o leitor compatível mesmo em reversão. Não apague partidas para acomodar o leitor anterior.

Os dois testes de contrato passaram em Linux com Node 22.23.5. O recorte não cobre atualização binária assinada, migração do armazenamento de um aparelho, todos os recursos da agenda, lojas ou proxy de produção. A revisão e143462 serve de referência técnica. Não há evidência nesse ensaio de versões instaladas pelo público.
