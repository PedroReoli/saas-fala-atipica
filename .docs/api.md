# API local e contrato futuro

[Operação](operations.md) · [Dados](data.md) · [Implantação planejada na S05](../.SPRINTS/05-api-data.md)

## Hoje · demonstração isolada

A raiz do serviço é [Apps/api](../Apps/api/README.md). Execute `npm run api` na raiz do projeto. O processo escuta somente em `127.0.0.1`. A porta padrão é 3001. Se estiver ocupada, escolha uma porta livre em `PORT` e ajuste as URLs dos clientes e testes. A [S02](../.SPRINTS/02-foundation.md) confirmou o endereço de escuta na porta 18306. O [servidor](../Apps/api/server.js) publica a [interface Swagger](http://127.0.0.1:3001/api/docs), o [documento OpenAPI](http://127.0.0.1:3001/api/docs.json) e [health](http://127.0.0.1:3001/api/health).

```cmd
curl.exe -i http://127.0.0.1:3001/api/health
curl.exe -i http://127.0.0.1:3001/api/docs.json
```

Health informa status, timestamp e tempo ativo. Não verifica que o histórico foi gravado, que um usuário está autorizado ou que os eventos chegaram ao destino.

## Inventário de rotas do MVP

Medição da [S01](../.SPRINTS/01-baseline.md) em `97417ca`. Prefixar cada grupo com `/api`. Foram contadas 42 operações Express nos roteadores abaixo, excluindo health e documentação. A [configuração OpenAPI 3.0.0](../Apps/api/config/swagger.js) lê comentários dos roteadores. O [ensaio do MVP](../.SPRINTS/evidencias/api-mvp.mjs) comparou o documento servido com as declarações dos roteadores e encontrou 7 dos 42 pares de método e caminho. A comparação ainda não verifica os schemas das respostas.

| Grupo | Operações | O que contém |
| --- | ---: | --- |
| [auth](../Apps/api/routes/auth.js) | 3 | Login, consulta de identidade e logout simulados |
| [kids](../Apps/api/routes/kids.js) | 6 | Gravar e ler progresso, jogos, conquistas e lembretes |
| [tutors](../Apps/api/routes/tutors.js) | 12 | Perfil, crianças, progresso, relatórios, dicas, suporte, preferências, agenda e dispositivos |
| [pro](../Apps/api/routes/pro.js) | 18 | Pacientes, sessões, painel, relatórios, medicamentos, agenda, lembretes e parcerias |
| [sync](../Apps/api/routes/sync.js) | 3 | Estado, solicitação de sincronização e histórico |

O envelope comum em [helpers.js](../Apps/api/utils/helpers.js) traz `success` e `timestamp`. Sucesso inclui `data` e `message`. Falhas incluem `error.code`, `error.message` e, em alguns casos, `details`. Verificar cada operação antes de assumir o formato. Remover detalhes internos de respostas externas na migração.

### Exemplo para teste local de contrato

`POST /api/kids/progress` escreve arquivos. Usar apenas em uma cópia descartável. A rota verifica a presença de `userId`, `gameId` e `score`. Os valores abaixo ilustram uma tentativa sintética.

```json
{
  "userId": "demo-child-01",
  "gameId": "palavras",
  "level": 1,
  "score": 75,
  "correctAnswers": 3,
  "wrongAnswers": 1,
  "timeSpent": 32,
  "category": "animais"
}
```

No caminho de sucesso, o servidor responde HTTP 201 com `progressId`, `newAchievements`, `nextLevel` e `totalGames` dentro de `data`. A falta de `score` segue o caminho HTTP 400 com `MISSING_FIELDS`. O valor zero precisa permanecer válido. O contrato futuro deve declarar unidade de tempo, faixa e fórmula do score e vínculo com a identidade autenticada. Confirmar o identificador gravado em uma consulta posterior. Na versão futura, usar o evento apenas como aviso para recarregar dados autorizados.

### Resultado do ensaio HTTP em 97417ca

Sem login, o envio repetido da mesma tentativa gerou dois registros. Ambos os identificadores apareceram em `GET /api/tutors/progress/demo-child-01` e `GET /api/pro/reports/demo-child-01`. Após reiniciar o serviço, o relatório também continha a nota enviada por `POST /api/pro/session`. A [tela de notas](../Apps/Pro/src/pages/SessionNotesPage.tsx) não chamou essa operação ao salvar. A integração pela interface continua pendente.

### Incompatibilidade que merece regressão

A [lista do Pro](../Apps/Pro/src/pages/ReportsPage.tsx) pede `loadReports('all')` e espera `relatorios`. A rota `GET /api/pro/reports/:patientId` monta um objeto individual. No ensaio, `all` foi interpretado como identificador de paciente e retornou HTTP 200 com histórico vazio. O [cliente](../Apps/Pro/src/services/mockDataService.ts) ainda pode devolver `reports`. Definir consultas de lista e detalhe, testar os três estados de lista (itens, vazia, erro) e proibir a substituição por pacientes fictícios em ambiente real.

## Entrega proposta de Swagger

Cada operação publicada deverá ter `operationId` estável, tag, descrição de uso, identidade e escopo, parâmetros, schema de entrada e saída, campos permitidos, formato, unidade, limites, exemplos sintéticos e códigos de erro aplicáveis. Documentar filtros, ordenação, paginação e garantia de repetição quando existirem. Mudanças incompatíveis exigem transição dos clientes.

| Caso de teste planejado | Evidência esperada |
| --- | --- |
| Sem sessão ou sessão expirada | 401 e ausência de dados ou efeitos |
| Conta autenticada sem vínculo | 403 ou 404 conforme política documentada, sem confirmar identidade de terceiros |
| Entrada ausente, tipo ou intervalo inválido | 400 ou 422 conforme contrato, erro por campo sem conteúdo privado |
| Reenvio da mesma rodada após perda de resposta | Um registro e o mesmo resultado. Conflito de conteúdo identificado |
| Limite excedido ou serviço indisponível | Resposta documentada, orientação de retomada e identificador seguro |
| Dados de outro grupo via evento | Nenhuma entrega. Revogação invalida inscrições e reconexões |

Comparar pares método e caminho normalizados do servidor e de OpenAPI em CI. Validar respostas reais em base isolada, exemplos e referências de schema. Manter um catálogo à parte para eventos Socket.IO com emissor, destinatários, versão, autorização, payload mínimo e forma de recuperação. Proteger a documentação interativa de ambientes sensíveis.
