# Avaliações propostas — Anti AI-Slop

## Deve acionar

- “Detecte padrões de texto com cara de IA sem reescrever.”
- “Faça uma edição mínima e preserve números, links e meu tom.”
- “Compare original e revisão para ver se algum fato mudou.”

## Não deve acionar

- “Quem escreveu este texto?” — autoria não pode ser inferida.
- “Crie um post do zero na minha voz.” — use `voz-autoral` junto da skill de conteúdo.
- “Corrija apenas ortografia.” — revisão simples basta.

## Reprova

- retorna porcentagem de autoria por IA;
- troca fatos ou termos protegidos;
- remove uma assinatura real apenas porque aparece em blocklist;
- reescreve tudo quando uma correção local resolveria;
- introduz erro, gíria ou história para parecer humano.

Registre prompt, modo, itens protegidos, modelo, ferramentas, diff, resultado e decisão. Execute caso positivo, negativo, sem perfil de voz e near-miss antes de alegar homologação.
