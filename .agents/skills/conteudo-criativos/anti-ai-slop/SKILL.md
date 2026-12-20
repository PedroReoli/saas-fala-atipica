---
name: anti-ai-slop
description: Detecta e remove padrões de escrita genérica ou mecanicamente produzida com edição mínima, preservando fatos, intenção, estrutura protegida e voz autoral. Use para auditar ou reescrever texto com “cara de IA”; não use para atribuir autoria, enganar detectores ou transformar toda preferência estilística em erro.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Revisão Anti AI-Slop
  aliases: anti-ai-slop, /anti-ai-slop, de-slop, remover cara de IA
  tags: skill, conteudo, escrita, revisao, anti-slop, reolios
  camada: 3_folha
  dominio: conteudo
  categoria: conteudo-criativos
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Conteudo Criativos]]"
---

# Revisão Anti AI-Slop

Corrija mecanismos de escrita, não uma lista eterna de palavras proibidas. Um texto simples, correto e específico pode permanecer intacto.

## Modos

- `detect`: aponta padrões, severidade e efeito; não reescreve.
- `rewrite`: faz a menor edição capaz de resolver os problemas confirmados.
- `compare`: verifica se uma revisão preservou conteúdo protegido.

Não mantenha um modo de “detecção de autoria”: sinais estilísticos não provam que um texto foi gerado por IA.

## Entrada mínima

Texto, objetivo, público, canal e itens que não podem mudar. Se houver perfil autorizado de `voz-autoral`, use-o como camada de proteção. Sem perfil, preserve os sinais humanos já presentes e não invente persona.

## Procedimento

1. Bloquear fatos, números, nomes, links, citações, código, frontmatter, CTA, ressalvas e intenção.
2. Ler o texto inteiro antes de editar e identificar sua espinha: tese, ordem e conclusão.
3. Marcar problemas por mecanismo:
   - **credibilidade:** claims inflados, certeza falsa, fonte inexistente ou experiência inventada;
   - **estrutura:** abertura que apenas anuncia importância, conclusão que repete, simetria artificial e triadas forçadas;
   - **ritmo:** frases com tamanho uniforme, parágrafos previsíveis, fragmentos performáticos e excesso de conectores;
   - **linguagem:** abstração sem objeto, falsa agência, jargão, intensificadores e sinônimos usados só para evitar repetição;
   - **relação:** bajulação, validação automática, falsa intimidade e perguntas retóricas sem função.
4. Priorizar P0 credibilidade, P1 padrões que dominam a leitura e P2 polimento opcional.
5. Reescrever estrutura antes do vocabulário quando o problema for rítmico ou argumentativo.
6. Fazer a edição mínima: remover, concretizar, fundir ou dividir; não substituir todo o texto por uma voz genérica diferente.
7. Comparar original e revisão contra a lista protegida e devolver diff/resumo das mudanças materiais.
8. Reler sem a lista de padrões e responder: o texto diz algo específico? Parece escrito para este leitor e este assunto?

## Falsos positivos

- Travessão, frase curta, lista de três ou palavra comum não são erros isoladamente.
- Texto técnico pode repetir termos para manter precisão.
- Padrões recorrentes do autor vencem preferências genéricas, salvo quando prejudicam clareza ou foram marcados para remoção.
- Não “humanize” introduzindo erro, gíria, opinião ou história falsa.

## Saída

No modo `detect`, entregue severidade, trecho, mecanismo, efeito e correção sugerida. No modo `rewrite`, entregue versão revisada, mudanças principais, itens preservados e dúvidas. Não forneça porcentagem de “probabilidade de IA”.

## Gate

- nenhum fato protegido mudou;
- nenhuma experiência ou opinião foi inventada;
- a revisão resolveu mecanismos, não apenas palavras;
- o texto manteve termos técnicos necessários e sinais reais de voz;
- a revisão ficou mais específica ou clara, não apenas mais curta;
- os casos de [evals.md](references/evals.md) orientaram a checagem aplicável.

Consulte [sources.md](references/sources.md) antes de reutilizar material externo. As avaliações documentadas permanecem propostas até execução registrada.
