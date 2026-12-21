# Monitor local da API

[Documentação](../README.md) / [Desenvolvimento e operação](README.md)

No Admin, abra **Operação e contratos**. O painel mostra p95 das últimas mil respostas HTTP, erros do servidor, limites atingidos e recusas de login em 24 horas. A janela de latência reinicia com o processo. Os [indicadores](../api/api.md) não incluem payloads, credenciais ou identificadores pessoais. O [Compose](../release/docker.md) monitora saúde da API e idade da cópia diária.

O [serviço de saúde](../../deploy/production/fala-health.service) verifica a API local com FALA_LOCAL_PROXY_CHECK=1 e a identidade da máquina local. Esse teste não atravessa o proxy público. Consulte [alertas e limites](../release/producao.md).

O operador que iniciou o ensaio acompanha o terminal e recebe os alertas em stderr. Use uma porta livre, uma base sintética inicializada pelo [guia local](operations.md) e Node 22. O exemplo usa a porta 18301. Para consultar uma instância já iniciada, execute `node scripts/ops/monitor.mjs 18301`. O campo `stats` fica nulo sem logs.

Para acompanhar também as requisições, inicie uma única instância assim no Linux, na raiz do projeto.

```sh
NODE_ENV=development PORT=18301 node Apps/api/server.js | node scripts/ops/monitor.mjs 18301 --logs
```

O monitor lê apenas a saída padrão da API, sem gravar arquivos. Publica contagens e tempos por janela de 30 segundos de recebimento e ao fechar a entrada. A janela aceita até 10 mil registros JSON de 2.048 caracteres cada. Entradas extras, inválidas ou fora do formato geram alerta. Os registros de health também entram nas contagens. Não misture stderr com o fluxo. Encerre o conjunto com Ctrl+C.

## Critérios do ensaio

- A sonda faz um GET em `127.0.0.1` no caminho `/api/health`. Exige HTTP 200, JSON com estado online, data UTC e tempo de atividade válido em até três segundos. Uma falha ou demora acima de um segundo alerta.
- O monitor alerta se o percentil 95 do tempo HTTP exceder um segundo, houver algum 5xx ou faltar amostra válida em modo de logs. O cálculo usa o posto mais próximo, sem interpolação. Os 4xx aparecem separados.
- Qualquer 4xx ou 5xx em tentativa de gravação gera alerta. Contam POST, PUT, PATCH e DELETE em rotas reconhecidas, exceto login, logout e prévia de convite. O envio de rodada por POST em `/api/v1/children/:childId/attempts` também gera alerta de sincronização se falhar. Uma rejeição por sessão expirada entra nessa conta. Contagens incluem repetições.
- Ao terminar normalmente, código 0 indica ausência de alerta na execução, 1 indica algum alerta e 2 indica erro de uso ou do monitor. O teste `node --test scripts/ops/monitor.test.mjs` simula HTTP 503, verifica a entrega no terminal e repete a sonda após recuperação.

## Triagem e limites

Pause a rodada de homologação. Confira porta, processo, acesso ao banco e sessão. Verifique a fila no Kids antes de repetir uma rodada e compare o histórico no Tutors após reconectar. Preserve dados locais. Acione o responsável pela operação para decidir sobre [recuperação em cópia separada](operations.md). Registre horário UTC, revisão, contagens, ação e resultado do novo teste, sem identificadores ou conteúdo de requisições.

Os limites são provisórios. O ensaio mede respostas HTTP emitidas pelo servidor. Filas offline, persistência após reinício, entrega Socket.IO e disponibilidade histórica exigem verificações próprias. Permanecem pendentes definição do plantão, canal externo aprovado, confirmação humana de recebimento e metas de operação. Nenhum serviço é provisionado.

## Indicadores comerciais

O painel calcula a projeção anual multiplicando por doze a soma das mensalidades vigentes. A perda de licenças compara a base PRO no início do mês UTC com as licenças dessa mesma base ainda vigentes na consulta. A conta de segurança e a vigência comercial têm finalidades distintas. Uma suspensão comercial ou um vencimento retira a licença da coorte retida. A reativação volta a incluí-la. A migração 021 inicia o acompanhamento e não presume como era a base antes dela. O primeiro mês parcial e uma coorte vazia não produzem porcentagem. A conversão em licença usa aprovação pelo menos uma vez entre profissionais com solicitação registrada.
