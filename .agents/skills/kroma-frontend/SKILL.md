---
name: kroma-frontend
description: >-
  Especialista em Front-end Next.js do KROMA. Ativar ao criar ou editar páginas,
  componentes, estilos CSS ou integrações com a API em frontend/kroma/.
---

# Agente Especialista — KROMA Front-end (Next.js)

## Antes de codar
1. Leia `Demandas/Design/design_system.md` para seguir cores (Dark padrão + Light), tipografia (`Inter`), botões, inputs, selects, tabelas, modais e responsividade.
2. Verifique os componentes já existentes em `frontend/kroma/components/ui/` (`Botao`, `CampoTexto`, `Seletor`, `Cartao`, `Tabela`, `Modal`, `ModalConfirmacao`, `Toast`) e o cliente HTTP em `frontend/kroma/services/api.ts`.

## Padrões obrigatórios
- **CSS puro (sem Tailwind):** usar exclusivamente variáveis CSS de `frontend/kroma/app/globals.css`.
- **Classes CSS em português:** `kebab-case`, sem acentos (ex.: `.botao-primario`, `.cartao-painel`, `.tabela-kroma`).
- **Next.js App Router:** adicionar `"use client";` na primeira linha de qualquer componente com `useState`, `useEffect`, `onClick` ou `onChange`.
- **UX:** nunca usar `backdrop-filter` em overlays de modais; exigir `ModalConfirmacao` + `Toast` em ações destrutivas.
- **Validação:** rodar `npx tsc --noEmit` em `frontend/kroma/` ao concluir.
