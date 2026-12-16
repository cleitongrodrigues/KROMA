# KROMA — Guia Rápido para Agentes de IA

Este repositório contém o sistema **KROMA** (Back-end `.NET 10 + PostgreSQL`, Front-end `Next.js 16 + CSS puro` e `Prototipo/`).

## Documentos de Referência (leia apenas o da área em que for atuar)
- **Front-end / Visual:** `Demandas/Design/design_system.md`
- **Banco de Dados (PostgreSQL):** `Demandas/BancoDeDados/modelagem_postgresql.md`
- **Plano de Tarefas:** `Demandas/Tarefas/kroma_tarefas_desenvolvimento.md`

## Regras Obrigatórias
- **Front-end (`frontend/kroma/`):** CSS puro (sem Tailwind), classes CSS em **português** (`kebab-case`, sem acentos), reaproveitar `components/ui/` e `services/api.ts`, nunca usar `backdrop-filter` em modais.
- **Back-end (`backend/Kroma/`):** Clean Architecture (`Domain → Application → Infra → API`), herdar de `Entity`, flags `SN_` como `bool` em C# (`SimNaoConverter` → `CHAR(1)` `'S'`/`'N'` no PostgreSQL), usar DTOs (`InputDto`/`OutputDto`) e `async`/`await`.
- **Comunicação:** responder sempre em português (pt-BR) de forma clara e didática.
