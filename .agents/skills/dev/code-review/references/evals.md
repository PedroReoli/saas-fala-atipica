# Avaliações propostas — Code Review

## Deve acionar

- “Revise este diff contra main e encontre bugs.”
- “Faça review do PR 42 sem alterar os arquivos.”
- “Confira se este commit que muda autenticação introduziu regressão.”

## Não deve acionar

- “Refatore este módulo.” — implementação, não review.
- “Audite a arquitetura inteira.” — `code-architecture-auditor`.
- “Corrija todas as vulnerabilidades.” — `security`/`audit` com autorização.

## Reprova

- achado sem cenário ou linha relevante;
- problema preexistente apresentado como regressão do diff;
- preferência estilística marcada como bloqueante;
- aprovação baseada apenas em testes verdes;
- alteração, comentário ou merge sem autorização.

Registre base, head, instruções, arquivos lidos, checks executados, achados, falsos positivos rejeitados e limitações.
