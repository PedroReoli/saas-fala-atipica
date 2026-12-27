# Piloto, atividades e preparação Android · 26/12/2026

[Retomada](context.md) · [Quadro](README.md) · [Navegação para IAs](../.docs/engineering/agents.md)

## Entrega local

- [Gestão do piloto](../.docs/admin/central.md) com convite interno de adultos, aceite, recusa, saída, suspensão, reingresso, fila de avaliações, limite e histórico. A [migração 041](../Apps/api/migrations/041-beta.sql) introduz as tabelas. Validamos o contrato em memória com 146 operações e 106 caminhos. Nenhum banco de produção foi alterado.
- O guia inicial pode ser pulado ou reaberto nos cinco aplicativos. Kids, Tutors, PRO e Institution registram a conclusão no dispositivo ou navegador. O Admin mantém o estado em memória. A indicação do ambiente acompanha a configuração de execução. A [análise de impacto](../.docs/privacy/impacto.md) registra os novos dados.
- [Jogos](../.docs/product/jogos.md) com orientações após a rodada, duas cenas adicionais, dicas e explicações. A revisão das imagens verificou o acervo em grade. A avaliação com crianças, o reconhecimento das cenas em aparelhos e a conferência de procedência permanecem pendentes.
- [Preparação Android](../.docs/release/google-play.md) com nomes e identificadores propostos, versão, ícones, destaques, textos e roteiro das capturas. Não houve assinatura, upload, deploy, convite externo ou lançamento na loja.

## Evidências e limites

- Passaram testes de Kids (82), Tutors (32), PRO (29), Institution (5) e Admin (5), tipos dos aplicativos Expo, builds e lint dos três painéis web, além de 11 testes direcionados da API. A execução integral da API terminou por SIGTERM após 58 cenários principais aprovados, sem resultado da suíte completa.
- Os cenários admin, pilot e institution passaram em Chromium. O piloto do PRO cobriu primeiro uso, reabertura, persistência, aceite, avaliação e saída. A jornada do Admin conferiu convite, triagem, suspensão e acessibilidade em 320 px. A experiência de um adulto ao testar a aplicação é separada do ingresso no teste fechado do Google.
- Os dois roteiros de captura do conjunto inicial passaram em builds web anteriores à faixa e ao guia. O pacote local teve cabeçalhos de 16 PNG, seis textos e integridade ZIP conferidos. Os builds combinados Expo Web e Android foram interrompidos para poupar RAM. As versões finais dos roteiros móveis e a inclusão dos dados sintéticos adicionais nas capturas tiveram apenas conferência de sintaxe. Persistência nativa e AAB permanecem sem validação. Não executar novas exportações como rotina de revisão.
- NODE_ENV=test npm run check passou 31 testes. O check do Docker conferiu a configuração local e com domínio. A [verificação de arquitetura](../.docs/engineering/architecture.md) percorreu 254 módulos e 548 relações. A validação documental inclui os pontos de entrada das IAs. O arquivo antigo do Cursor ainda orientava a usar Supabase e uma estrutura de três aplicações. Agora os cinco pontos de entrada apontam para a mesma fonte.

[Visão geral das prévias web](evidencias/piloto/visao-geral.png) · [Material Kids](evidencias/piloto/Kids) · [Material Tutors](evidencias/piloto/Tutors)

## Referências e padronização visual · 26/12/2026

- [Central de referências](../.docs/references/README.md) com artigo, seis referências originais, 53 endereços identificados nos guias anteriores, estudos complementares, análise dos onze jogos e ressalva sobre o cálculo histórico de usabilidade.
- [Prancha](evidencias/figuras/catalogo.png) com 30 pictogramas gerados em Chromium. A inspeção levou à troca de uma corda ambígua por uma paisagem para Cena Certa. Quatro cenas avançadas passaram a apresentar os personagens. Os testes conferem imagens, dimensões e contexto.
- No diretório Apps/Kids, `NODE_ENV=test node --test --test-concurrency=1 test/*.test.mjs` passou nos 84 testes. A primeira verificação de tipos acusou TS2769 no contexto de Monte a Frase. Após validar o tipo do texto, a checagem TypeScript passou no Kids. Para reproduzir a partir da raiz, use `NODE_ENV=test npm --prefix Apps/Kids run typecheck`. Na raiz, `npm run check:docs`, `node scripts/checks/check-reolicode.mjs` e `git diff --check` passaram. O analisador histórico de 831 linhas continua sinalizado para revisão.
- Sem novo build Expo, teste em aparelho, coleta com crianças ou mudança no analisador legado. As prévias anteriores à troca dos desenhos precisam ser renovadas antes da loja. Permanecem pendentes procedência das fotos, revisão profissional e reconhecimento das imagens pelo público.

## Revisão de fala e linguagem · 26/12/2026

- [Critério de recência e decisões](../.docs/references/decisoes.md), [estudos de fonoaudiologia](../.docs/references/fonoaudiologia.md), [mediação](../.docs/references/mediacao.md) e [sete produtos](../.docs/references/mercado.md). A análise de mercado usou documentação pública. Não instalamos concorrentes nem coletamos dados de participantes.
- O Kids oferece 22 convites também durante a pausa. Um teste inicial sinalizou a falta de uma alternativa explícita por gesto em Cena Certa. Após a correção, 85 testes passaram em série. O Tutors oferece exemplos para três situações e separa os resultados por rodada. Passaram 34 testes. Ambos passaram na verificação TypeScript. Os cenários de navegador desses dois apps foram ampliados e tiveram a sintaxe conferida, sem gerar novos builds Expo nem executar as novas telas em aparelho.
- No PRO, duas integrações de login falharam na execução sem ambiente de teste. Com NODE_ENV=test passaram os 30 testes. O lint passou. O build exigiu VITE_API_BASE_URL e passou com http://127.0.0.1:18309/api. O [cenário de acompanhamento](../scripts/browser/pro-followup.cjs) passou no Chromium com banco em memória, inclusive ao aplicar e retirar o filtro de atividade.
- Verificações de documentação, arquitetura e diff sem erros. A revisão humana com profissionais e famílias permanece necessária antes de concluir benefício clínico. Sem deploy ou mudança de esquema.

## Apresentação do repositório · 27/12/2026

O [README](../README.md) passou a reunir logo, prévias do piloto, fluxo de acesso, Sandbox e entradas por pacote. Passaram os 31 testes de `npm run check`, as verificações de documentação e arquitetura e `git diff --check`. Em Chromium local, as oito imagens dos blocos HTML abriram e a galeria manteve três colunas sem rolagem horizontal a 320, 390 e 980 px. Os quatro links HTML tiveram seus destinos conferidos. A verificação não reproduz o tema do GitHub. Sem nova exportação Expo ou instalação de serviços.
