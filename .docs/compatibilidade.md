# Compatibilidade das versões anteriores

**20/12/2026 · Atualizar o Tutors antes de distribuir os cinco jogos novos.** O leitor da revisão e143462 reconhece somente os seis códigos originais. Uma única rodada de Casa das Rimas no histórico invalida a resposta inteira para esse leitor. O [leitor atual](../Apps/Tutors/src/family/api.ts) reconhece os onze códigos. O Pro anterior aceita o novo valor como texto.

## Ensaio de contrato

Na raiz, com as dependências da API instaladas, execute `node --test Apps/api/test/compatibility.test.js`. O [teste](../Apps/api/test/compatibility.test.js) encaminha mensagens HTTP em memória ao Express atual com SQLite descartável, sem conexão de rede. Os validadores reproduzem os campos consumidos por e143462. A referência veio de leitura estática dos fontes no Git. Nenhum aplicativo arquivado foi executado.

| Consumidor | Resultado verificado |
| --- | --- |
| Kids v1 | Login, vínculo único, seis jogos originais, recibo com os campos enviados e uma gravação por requestId. Reenvio idêntico devolve o mesmo recibo. Alterar o conteúdo da mesma chave retorna 409. Logout revoga o acesso. |
| Tutors v1 | Histórico vazio e seis rodadas antigas passam pelo leitor anterior. Com a sétima rodada de um novo jogo, a rejeição se concentra no campo game. |
| Pro v1 | O modelo da primeira página de atividades aceita o histórico com os dois catálogos. |
| Institution v1 | O login do gestor e o formato da organização continuam válidos. |
| Tentativas de gravação v1 | Sem sessão retorna 401. Responsável e profissional recebem 403. Enviar userId no corpo retorna 400. A contagem permanece em seis partidas. |
| MVP | As [42 operações anteriores](migration.md) retornam 404 em 84 tentativas, uma por operação sem credencial e outra com sessão profissional v1. O contador de alterações do SQLite permanece igual durante as tentativas. |

## Mudança de acesso na migração 013

Os ensaios anteriores não garantem a entrada de clientes antigos sem convite. Antes de uma atualização autorizada, testar uma cópia isolada, identificar equipes com mais de cinco vínculos e crianças sem profissional, reconciliar com os responsáveis e preparar a aprovação individual. A nova API nega cadastro pelo Tutors legado e não concede licenças retroativas. Distribuir Admin, PRO, Tutors e Kids compatíveis em conjunto com a API. Validar convite, expiração, suspensão e retomada antes de reabrir. Não aplicar em produção até existir um processo para famílias sem profissional disponível. Uma reversão requer o [plano de restauração](backup.md).

## Migrações 014 a 017

**A migração 014 suspende todas as licenças profissionais ativas anteriores.** Antes de qualquer adoção autorizada, planejar janela de manutenção, testar a restauração, preparar revisão de habilitação e condições comerciais de cada profissional e comunicar o impacto nas famílias. Ativar pelo novo Admin após a revisão, verificar acesso do responsável e da criança e só então reabrir. Nunca marcar habilitações automaticamente. A licença sintética do seed só vale em desenvolvimento.

A 015 introduz o plano, a 016 introduz a continuidade e a 017 introduz os boletins e índices de auditoria. Atualizar API e Admin antes dos demais clientes. O novo Kids interpreta 404 de recomendações como perda de vínculo. Clientes antigos não conhecem a recuperação de equipe nem as novas exigências comerciais. Ensaiar fila, expiração e substituição com o Tutors compatível.

## Ordem de atualização

1. Identifique as versões instaladas e confira as filas pendentes por perfil. Preserve o armazenamento local e a origem da API. Se houver clientes MVP, interrompa a atualização desse grupo e faça a transição de identidade e vínculos separadamente. As rotas antigas permanecem desativadas.
2. Antes de atualizar o Kids, disponibilize a API compatível e o Tutors que aceita onze jogos. Confira em dispositivo de teste a consulta de um histórico misto, a troca de criança e a ausência de conteúdo de outro perfil. Onde não for possível confirmar a versão familiar, adie a distribuição dos jogos novos.
3. Atualize o Kids, confira o recibo de uma rodada antiga pendente e só então inicie um jogo novo. Compare os totais com a visão do profissional. Se ocorrer falha, suspenda a distribuição e preserve a fila. Após receber novos códigos, mantenha o leitor compatível mesmo em reversão. Não apague partidas para acomodar o leitor anterior.

Os dois testes de contrato passaram em Linux com Node 22.23.5. O recorte não cobre atualização binária assinada, migração do armazenamento de um aparelho, todos os recursos da agenda, lojas ou proxy de produção. A revisão e143462 serve de referência técnica. Não há evidência nesse ensaio de versões instaladas pelo público.
