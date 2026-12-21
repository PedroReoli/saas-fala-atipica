# Interface, identidade e conteúdo

[Documentação](../README.md) / [Produto e jornadas](README.md)

<details>
<summary>Nesta página</summary>

- [O que preservar](#o-que-preservar)
- [Jornadas de primeira utilização propostas](#jornadas-de-primeira-utilização-propostas)
- [Protocolo de revisão proposto](#protocolo-de-revisão-proposto)
- [Direção para o site](#direção-para-o-site)
- [Sistema de interface · S06](#sistema-de-interface--s06)

</details>

[Produto](product.md) · [S06 · desenho](../../.SPRINTS/06-design.md) · [S11 · site](../../.SPRINTS/11-site.md)

## O que preservar

Preservar a proposta do FalaAtípica e as cores. A navegação, as telas e os textos serão redesenhados em torno da tarefa que a pessoa veio resolver. Fontes de implementação do MVP em [Kids](../../Apps/Kids/src/constants/colors.ts), [Tutors](../../Apps/Tutors/src/constants/colors.ts) e [Pro](../../.old-archives/mvp/pro-4fc0043/styles/colors.css).

| Papel atual | Cor |
| --- | --- |
| Azul principal | `#1e88e5` |
| Verde, vermelho e amarelo | `#43a047` · `#e53935` · `#fbc02d` |
| Fundo escuro e superfície clara | `#054776` · `#f4f6ff` |
| Texto e inverso | `#3c3c3c` · `#ffffff` |
| Roxo complementar já usado no Pro | `#9c27b0` |

Antes de adotar um par de cores, medir o contraste no tamanho usado. Reservar cores vivas para ilustrações, bordas ou superfícies quando não permitirem leitura. Associar símbolo e texto aos estados. Uma especialidade nunca depende apenas de cor.

## Jornadas de primeira utilização propostas

| Tela inicial | Ação que deve ficar evidente | Alternativa quando faltam dados |
| --- | --- | --- |
| Kids | Escolher um desenho e começar. Repetir áudio e pausar ao alcance | Mostrar uma atividade disponível localmente ou oferecer nova tentativa |
| Tutors | Conferir hoje e a próxima orientação da criança selecionada | Explicar como vincular uma criança ou iniciar a primeira atividade |
| Pro | Encontrar paciente ou abrir a próxima sessão | Cadastrar ou solicitar vínculo conforme a permissão |
| Institution | Selecionar grupo e período | Criar grupo ou solicitar acesso. Explicar quando um recorte é restrito |

Organizar cada tela com uma ação prioritária. Manter ações secundárias acessíveis e adiar campos avançados até serem necessários. Durante a gravação, evitar envios duplicados. Mostrar sucesso só após confirmação. Distinguir “Ainda não há atividades”, “Sem conexão. Tentar novamente” e “Você não tem acesso a este registro”.

## Protocolo de revisão proposto

- Testar web estreita a partir de 320 px, tablet e desktop. Validar os aplicativos em dispositivos móveis com texto ampliado, leitor de tela e redução de movimento.
- Usar alvos de toque de pelo menos 44 unidades lógicas como referência local. Conferir rótulos, ordem de leitura, teclado, foco após diálogo, zoom, contraste AA e alternativa visual para sons. Não iniciar áudio inesperado.
- Entregar uma tarefa sem ensinar o caminho. Registrar conclusão sem ajuda, hesitações, erro crítico, tempo e intervenções. Anotar versão, dispositivo, perfil e tamanho da amostra. Em testes com crianças, preparar supervisão e autorizações adequadas.
- Repetir após ajustes. Qualquer troca de criança, falsa confirmação de gravação ou exposição de dados bloqueia a jornada. Definir critérios por perfil antes do estudo. Não declarar validação com uma demonstração interna.

## Direção para o site

Abrir com o público, apresentar uma tarefa concreta e oferecer uma ação disponível. Mostrar telas reais com dados fictícios. Organizar o restante por famílias, profissionais e instituições, seguido de funcionamento, privacidade, dúvidas e contato. Identificar claramente o que está em desenvolvimento. Reservar a história acadêmica para uma página secundária.

Rascunho de abertura para revisão: **“Atividades para a criança, acompanhamento para a família.”** Abaixo, mostrar um exemplo de atividade e o resumo que o responsável verá. Usar “Conhecer as atividades” apenas se o destino existir. Remover percentuais de software, alegações clínicas sem fonte e animações que atrasem a leitura.

Separar dados do [painel de pesquisa](../../Apps/site/src/app/usabilidade/analise/page.tsx) de qualquer geração sintética. Existe [automação de preenchimento](../../.old-archives/mvp/site-1b1dec6/scripts/fill-usability-form.py). Sua presença exige verificar a procedência da amostra. Não prova que ela tenha sido usada. Não executar contra formulários reais, publicar respostas identificáveis ou usar resultados de origem incerta em marketing.

## Sistema de interface · S06

A [bancada de jornadas](../../.SPRINTS/evidencias/design/index.html) usa dados sintéticos locais e permite alternar seis estados. As jornadas do produto devem confirmar gravações no servidor. A bancada apenas simula as interações.

| Perfil | Caminho mais curto | Ação adiada |
| --- | --- | --- |
| Kids | Escolher desenho, ouvir se quiser, responder, receber incentivo | Conta e sincronização detalhada na área do responsável |
| Tutors | Identificar criança, conferir hoje e próximo encontro, abrir orientação | Histórico completo e edição do vínculo |
| Pro | Localizar paciente e sessão, escrever, revisar, confirmar e reabrir | Compartilhar resumo em decisão separada |
| Institution | Selecionar grupo e período, verificar se o total pode ser exibido | Gestão de membros e criação de turma |

Na [web](../../Apps/shared/web/base.css), use a classe fa-app, fonte do sistema, corpo de 1 rem, subtítulos e títulos fluidos, espaçamento de 4 a 32 px e alvo de pelo menos 44 px. Use [Button, Field, Notice e Dialog](../../Apps/shared/web/index.tsx) para nome acessível, instrução, erro e restauração de foco. As ações principais usam branco sobre azul escuro. Cores vivas pontuam a interface. Destaques amarelos recebem texto escuro.

| Par | Contraste calculado |
| --- | --- |
| #054776 e branco | 9,68 para 1 |
| #054776 e #F4F6FF | 8,98 para 1 |
| #3C3C3C e branco | 11,03 para 1 |
| #054776 e #FBC02D | 5,84 para 1 |

O azul principal, verde e vermelho com branco atingem 3,68, 3,30 e 4,23 para 1 respectivamente. Evitar essa combinação em texto normal. Indicar estado também por palavras e símbolos.

Em [Kids](../../Apps/Kids/src/ui/index.ts) e [Tutors](../../Apps/Tutors/src/ui/index.ts), Screen inclui área segura e rolagem. Header aceita retorno. Action comunica espera e bloqueia o segundo toque durante o envio. Field associa o rótulo. QueryState distingue espera, vazio, perda de rede, erro, acesso negado e confirmação. O Kids usa textos e ações maiores e o Tutors aproxima os dados de leitura recorrente.

Para repetir a validação do protótipo, execute `npm --prefix scripts/browser ci --include=dev` e `node scripts/browser/design.cjs` com o Chromium do Playwright instalado ou CHROME apontando ao executável local.
