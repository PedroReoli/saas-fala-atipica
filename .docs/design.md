# Interface, identidade e conteúdo

[Produto](product.md) · [S06 · desenho](../.SPRINTS/06-design.md) · [S11 · site](../.SPRINTS/11-site.md)

## O que preservar

Preservar a proposta do FalaAtípica e as cores. A navegação, as telas e os textos serão redesenhados em torno da tarefa que a pessoa veio resolver. Fontes de implementação do MVP em [Kids](../Apps/Kids/src/constants/colors.ts), [Tutors](../Apps/Tutors/src/constants/colors.ts) e [Pro](../Apps/Pro/src/styles/colors.css).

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

Separar dados do [painel de pesquisa](../Apps/site/src/app/usabilidade/analise/page.tsx) de qualquer geração sintética. Existe [automação de preenchimento](../Apps/site/scripts/fill-usability-form.py). Sua presença exige verificar a procedência da amostra. Não prova que ela tenha sido usada. Não executar contra formulários reais, publicar respostas identificáveis ou usar resultados de origem incerta em marketing.
