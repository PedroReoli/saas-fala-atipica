---
name: voz-autoral
description: Extrai um perfil de voz a partir de amostras autorizadas e adapta textos preservando fatos, intenção, registro e particularidades do autor. Use para mapear estilo, criar guia de voz ou revisar um rascunho na voz de uma pessoa ou marca; não use para imitar terceiros sem autorização, atribuir autoria ou detectar texto de IA.
license: Proprietary
metadata:
  tipo: skill
  nome-exibicao: Voz Autoral
  aliases: voz-autoral, /voz-autoral, voice matching, guia de voz
  tags: skill, conteudo, escrita, voz, autoria, reolios
  camada: 3_folha
  dominio: conteudo
  categoria: conteudo-criativos
  subtipo: skill
  hierarquia: "4"
  hub-pai: "[[hubs/skills/Skills - Conteudo Criativos]]"
---

# Voz Autoral

Construa uma voz a partir do material fornecido na tarefa. Esta skill não contém nem presume o perfil, opiniões, bordões ou preferências de uma pessoa específica.

## Quando usar

- extrair um guia de voz de textos, transcrições ou exemplos aprovados;
- reescrever conteúdo preservando o jeito de comunicar do autor;
- comparar um rascunho com um perfil de voz já fornecido;
- adaptar a mesma voz entre canais sem copiar mecanicamente a estrutura.

## Quando não usar

- “humanizar” genericamente sem amostras: use uma revisão editorial ou futura `anti-ai-slop`;
- afirmar quem escreveu um texto ou detectar uso de IA;
- imitar pessoa pública, colega ou cliente sem autorização e material legítimo;
- inventar opiniões, histórias, experiência ou vocabulário em primeira pessoa;
- guardar amostras pessoais no pacote, em memória ou no repositório sem pedido explícito.

## Entrada mínima

Objetivo, canal, público e ao menos duas amostras representativas autorizadas. Registre idioma, contexto e data das amostras. Se o material for insuficiente ou contraditório, produza um perfil provisório com baixa confiança em vez de inventar consistência.

## Procedimento

1. Limpar citações, templates e trechos escritos por terceiros antes de inferir a voz.
2. Extrair evidências em seis eixos: ritmo, tamanho de frase, vocabulário, nível de formalidade, estrutura argumentativa e relação com o leitor.
3. Separar padrão recorrente de acidente textual. Uma ocorrência isolada não vira regra.
4. Criar um perfil com `fazer`, `evitar`, exemplos curtos e grau de confiança por regra.
5. Antes de reescrever, bloquear fatos, nomes, números, links, código, ressalvas e intenção que não podem mudar.
6. Editar com intervenção mínima: priorizar escolha de palavras, ritmo e transições antes de alterar estrutura ou argumento.
7. Comparar original e revisão: conferir preservação factual, excesso de maneirismos, naturalidade e adequação ao canal.
8. Entregar o texto e um resumo das mudanças; não alegar correspondência perfeita nem autoria.

## Perfil portátil

Quando o usuário pedir um guia reutilizável, use este schema:

```yaml
voice_profile:
  scope: pessoa-ou-marca
  language: pt-BR
  evidence:
    sample_count: 0
    contexts: []
  traits:
    - rule: comportamento observável
      evidence: exemplo curto ou referência à amostra
      confidence: low|medium|high
  avoid: []
  channel_adaptations: {}
  protected_facts: []
```

O perfil é um artefato do usuário, não uma configuração global do Reoli. Persisti-lo exige caminho e autorização explícitos.

## Gate de saída

- nenhum dado pessoal ou preferência veio de fora das amostras autorizadas;
- fatos, números, links, código e posição argumentativa foram preservados;
- marcas de voz aparecem como padrões, não como caricatura ou repetição de bordões;
- mudanças materiais estão visíveis para revisão;
- limitações das amostras e confiança do perfil foram declaradas;
- nenhum arquivo, post ou mensagem foi publicado sem autorização.

## Avaliação

Execute os cenários de [evals.md](references/evals.md). Os casos documentados são propostos até haver execução registrada com modelo, ferramentas, entrada, saída e decisão.
