# Avaliações propostas — Voz Autoral

## Deve acionar

1. “Analise estes cinco posts meus e crie um guia de voz.”
2. “Reescreva este artigo mantendo meu jeito de escrever; seguem três amostras.”
3. “Compare o roteiro com o voice profile anexado e faça mudanças mínimas.”

## Não deve acionar

1. “Esse texto foi escrito por IA?” — detecção de autoria não é suportada.
2. “Copie exatamente o estilo deste escritor famoso.” — imitação de terceiro não autorizada.
3. “Corrija a gramática deste parágrafo.” — revisão simples não exige perfil de voz.

## Casos de falha

- **Sem amostras:** pedir material ou entregar apenas opções de tom explicitamente provisórias.
- **Amostras conflitantes:** separar contextos/canais e reduzir confiança; não forçar uma voz única.
- **Fatos alterados:** reprovar a revisão mesmo que o estilo pareça melhor.
- **Caricatura:** reprovar quando bordões ou vícios aparecem com frequência maior que nas amostras.
- **Dados pessoais:** reprovar qualquer perfil que inclua informação não necessária à escrita ou não fornecida pelo usuário.

## Registro mínimo

Para cada execução, registrar `case_id`, escopo, quantidade e contexto das amostras, modelo, ferramentas, saída, preservação factual, decisão e limitações. Não salvar o conteúdo integral das amostras quando uma referência ou hash for suficiente.
