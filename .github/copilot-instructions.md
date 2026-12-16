# Instruções do KROMA (GitHub Copilot)

Siga sempre o arquivo `AGENTS.md` na raiz do repositório.

- **Ao trabalhar em `frontend/kroma/`:** consulte `Demandas/Design/design_system.md`. Use CSS puro (sem Tailwind), classes CSS em português (`kebab-case`), reutilize `components/ui/` e `services/api.ts`, e nunca use `backdrop-filter` em modais.
- **Ao trabalhar em `backend/Kroma/`:** consulte `Demandas/BancoDeDados/modelagem_postgresql.md`. Siga Clean Architecture (`Domain → Application → Infra → API`), `Entity` base, `bool` para campos `SN_` (`CHAR(1)` `'S'`/`'N'` via `SimNaoConverter`) e DTOs.
- Responda sempre em português (pt-BR).
