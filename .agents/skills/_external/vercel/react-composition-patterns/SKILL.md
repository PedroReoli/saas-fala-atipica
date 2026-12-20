---
name: react-composition-patterns
description: Refatora APIs de componentes React com composição, compound components, providers e variantes explícitas. Use ao reduzir proliferação de props booleanas ou desenhar bibliotecas reutilizáveis; não use para otimização de runtime nem para estado global sem relação com composição.
license: MIT
metadata:
  tipo: skill
  nome-exibicao: Padrões de composição React
  aliases: react-composition-patterns, /react-composition-patterns, vercel-composition-patterns
  tags: skill, frontend, react, arquitetura
  categoria: frontend
  upstream: vercel-labs/agent-skills
  upstream-skill: skills/composition-patterns
  author: Vercel
  version: '1.0.0'
  adaptado-em: "2026-10-20"
---

# React Composition Patterns

## Integração Reoli

Esta skill trata a API e a arquitetura de componentes. Para performance React use `react-performance`; para direção visual use `frontend-design`. Confirme a versão de React do projeto antes de aplicar APIs de React 19.

### Critério de aceite

- a mudança reduz combinações inválidas ou acoplamento sem alterar comportamento observável;
- variantes e contratos públicos ficam explícitos e tipados quando a stack permite;
- testes/casos de uso existentes permanecem válidos, ou a quebra é documentada;
- APIs específicas de React 19 só são usadas após confirmar a versão.

Origem e situação da licença: consulte [NOTICE.md](NOTICE.md).

Composition patterns for building flexible, maintainable React components. Avoid
boolean prop proliferation by using compound components, lifting state, and
composing internals. These patterns make codebases easier for both humans and AI
agents to work with as they scale.

## When to Apply

Reference these guidelines when:

- Refactoring components with many boolean props
- Building reusable component libraries
- Designing flexible component APIs
- Reviewing component architecture
- Working with compound components or context providers

## Rule Categories by Priority

| Priority | Category                | Impact | Prefix          |
| -------- | ----------------------- | ------ | --------------- |
| 1        | Component Architecture  | HIGH   | `architecture-` |
| 2        | State Management        | MEDIUM | `state-`        |
| 3        | Implementation Patterns | MEDIUM | `patterns-`     |
| 4        | React 19 APIs           | MEDIUM | `react19-`      |

## Quick Reference

### 1. Component Architecture (HIGH)

- `architecture-avoid-boolean-props` - Don't add boolean props to customize
  behavior; use composition
- `architecture-compound-components` - Structure complex components with shared
  context

### 2. State Management (MEDIUM)

- `state-decouple-implementation` - Provider is the only place that knows how
  state is managed
- `state-context-interface` - Define generic interface with state, actions, meta
  for dependency injection
- `state-lift-state` - Move state into provider components for sibling access

### 3. Implementation Patterns (MEDIUM)

- `patterns-explicit-variants` - Create explicit variant components instead of
  boolean modes
- `patterns-children-over-render-props` - Use children for composition instead
  of renderX props

### 4. React 19 APIs (MEDIUM)

> **⚠️ React 19+ only.** Skip this section if using React 18 or earlier.

- `react19-no-forwardref` - Don't use `forwardRef`; use `use()` instead of `useContext()`

## How to Use

Read individual rule files for detailed explanations and code examples:

```
rules/architecture-avoid-boolean-props.md
rules/state-context-interface.md
```

Each rule file contains:

- Brief explanation of why it matters
- Incorrect code example with explanation
- Correct code example with explanation
- Additional context and references

## Full Compiled Document

For the complete guide with all rules expanded: `AGENTS.md`
