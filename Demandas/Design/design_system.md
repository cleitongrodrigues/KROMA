# KROMA — Design System & Guia de Identidade Visual

Documento oficial de referência visual do **KROMA** para criação de novas telas no front-end (**Next.js com CSS puro**, sem Tailwind). Sempre referencie este arquivo ao pedir para a IA gerar ou ajustar qualquer componente ou página.

---

## 1. Regras Gerais de UI/UX
- **CSS puro** com variáveis CSS (`:root` / `[data-theme="dark"]` e `[data-theme="light"]`) — **não usar Tailwind**.
- **Classes CSS sempre em português** (em `kebab-case`, sem acentos): ex.: `.botao-primario`, `.cartao-painel`, `.campo-texto`, `.tabela-dados`, `.modal-detalhes`. Facilita a leitura e a manutenção futura.
- **Tema Dark** é o padrão do sistema, com suporte completo a **Tema Light**.
- **Visual limpo e minimalista:** evitar poluição visual, excesso de badges coloridos e caixas destacadas sem necessidade.
- **Performance em modais:** **nunca usar `backdrop-filter: blur(...)`** em overlays de modais (causa lentidão no mouse).
- **Ações destrutivas:** toda exclusão ou limpeza de dados exige **modal de confirmação** seguido de **toast** de confirmação no padrão do sistema.

---

## 2. Paleta de Cores (Tokens CSS)

### Tema Dark (Padrão)
```css
:root,
:root[data-theme="dark"] {
  /* Superfícies */
  --bg-canvas: #090a0e;
  --bg-sidebar: #0e0f15;
  --bg-topbar: #0b0c11;
  --bg-column: #0d0e14;
  --bg-card: #15161f;
  --bg-card-hover: #191b26;
  --bg-control: #11121a;
  --bg-control-hover: #171924;
  --bg-elevated: #14151e;
  --bg-active-nav: #1c1b29;
  --bg-badge: #171822;
  --bg-avatar: #232533;

  /* Bordas */
  --border-subtle: #191a24;
  --border-default: #222432;
  --border-strong: #2e3144;
  --card-divider: #1f212e;

  /* Textos */
  --text-primary: #f1f2f6;
  --text-secondary: #a2a6b8;
  --text-muted: #707488;
  --text-dim: #55596d;

  /* Destaque (Roxo KROMA) */
  --accent: #7c3aed;
  --accent-bright: #8b5cf6;
  --accent-hover: #6d28d9;
  --accent-text: #a78bfa;
  --accent-soft-bg: rgba(124, 58, 237, 0.14);
  --accent-soft-border: rgba(139, 92, 246, 0.28);

  /* Semânticas */
  --status-success-text: #34d399;
  --status-warning-text: #f59e0b;
  --status-danger-text: #f87171;

  /* Sombras */
  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.35);
  --shadow-popover: 0 16px 40px rgba(0, 0, 0, 0.55);
}
```

### Tema Light
```css
:root[data-theme="light"] {
  --bg-canvas: #f6f7fb;
  --bg-sidebar: #ffffff;
  --bg-topbar: #ffffff;
  --bg-column: #eef0f6;
  --bg-card: #ffffff;
  --bg-card-hover: #fcfcfe;
  --bg-control: #f8f9fc;
  --bg-control-hover: #f0f2f8;
  --bg-elevated: #ffffff;
  --bg-active-nav: #f1edff;
  --bg-badge: #e6e9f2;
  --bg-avatar: #e9ecf5;

  --border-subtle: #e5e8f0;
  --border-default: #dce0ec;
  --border-strong: #c6ccdc;
  --card-divider: #eef0f6;

  --text-primary: #141724;
  --text-secondary: #4e546a;
  --text-muted: #767d94;
  --text-dim: #979db2;

  --accent: #7c3aed;
  --accent-bright: #8b5cf6;
  --accent-hover: #6d28d9;
  --accent-text: #6d28d9;
  --accent-soft-bg: rgba(124, 58, 237, 0.09);
  --accent-soft-border: rgba(124, 58, 237, 0.24);

  --status-success-text: #047857;
  --status-warning-text: #b45309;
  --status-danger-text: #b91c1c;

  --shadow-card: 0 1px 3px rgba(15, 23, 42, 0.06);
  --shadow-popover: 0 16px 40px rgba(15, 23, 42, 0.14);
}
```

---

## 3. Tipografia
- **Fonte padrão única:** `Inter` (`font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;`).
- **Não misturar fonte monoespaçada** em breadcrumbs, labels, nomes de branch em tabelas ou campos de formulário — usar sempre `font-family: inherit` (`Inter`) para manter unidade visual.
- **Escala tipográfica:**
  - Título de página (`h1`): `18px–20px`, `font-weight: 600–700`, `color: var(--text-primary)`.
  - Subtítulo / descrição de página: `12.5px–13px`, `color: var(--text-muted)`.
  - Título de seção / card: `13px–14px`, `font-weight: 600`, `color: var(--text-primary)`.
  - Texto padrão / inputs / células de tabela: `12.5px–13px`, `font-weight: 400–500`.
  - Labels de campo e cabeçalhos de tabela: `11px–12px`, `font-weight: 600`, `color: var(--text-muted)` (sem `text-transform: uppercase` em tabelas).

---

## 4. Botões
- **Raio padrão:** `border-radius: 7px`.
- **Altura padrão:** `32px` em barras de filtro/ferramentas; `34px–36px` em formulários e rodapés de modal.
- **Variantes:**
  - **Primário (`.botao-primario`):** `background: var(--accent)`, `color: #ffffff`, `border: none`, hover `var(--accent-hover)`. Usar apenas para a ação principal da tela/modal.
  - **Secundário (`.botao-secundario`):** `background: var(--bg-control)`, `color: var(--text-primary)`, `border: 1px solid var(--border-default)`, hover `var(--bg-control-hover)`.
  - **Perigo / Destrutivo (`.botao-perigo`):** texto `#f87171` (dark) / `#b91c1c` (light), borda sutil avermelhada `rgba(248, 113, 113, 0.3)` e fundo transparente ou suave no hover.
  - **Ícone (`.botao-icone`):** `28px×28px`, fundo transparente, `border-radius: 6px`, hover `var(--bg-elevated)`.

---

## 5. Inputs, Textareas, Selects e Checkboxes
- **Inputs e Textareas:**
  - `background: var(--bg-card)` (ou `var(--bg-control)` em barras de filtro).
  - `border: 1px solid var(--border-subtle)` (ou `var(--border-default)`), `border-radius: 7px`, `padding: 7px 10px`, `font-size: 12.5px`, `color: var(--text-primary)`.
  - **Focus:** `border-color: var(--accent-soft-border)`, `outline: none`.
- **Selects (padrão dos cards):**
  - Nunca deixar borda branca/cinza nativa do navegador.
  - Usar wrapper flex (`.seletor-campo`) com `select` usando `appearance: none; background: transparent; border: none; color: var(--text-primary);` + ícone `ChevronDownIcon` discreto à direita.
- **Checkboxes:**
  - Minimalistas (`15px×15px`, `border-radius: 4px`, borda `var(--border-strong)`, fundo `var(--accent)` com ícone branco quando marcado).
  - Em listas de opções (ex.: modal de PR), usar linhas flat sem fundo roxo pesado e mover explicações longas para tooltip (`title`).

---

## 6. Cards e Painéis
- **Painéis / Cards de conteúdo (`.cartao-painel`):**
  - `background: var(--bg-card)`
  - `border: 1px solid var(--border-default)`
  - `border-radius: 10px`
  - `padding: 16px`
- **Cards do Kanban (fechados):**
  - Minimalistas: exibir apenas tipo, código, título, prioridade, responsáveis, progresso de checklist/testes e data de entrega.
  - **Não poluir** o card fechado com nome de branch, PR ou merge (esses detalhes ficam dentro do modal na seção *Desenvolvimento*).

---

## 7. Grids e Tabelas
- **Padrão único do sistema:**
  - **Container:** `border: 1px solid var(--border-default); border-radius: 8px; background: var(--bg-card); overflow-x: auto;`
  - **Cabeçalho (`thead th`):** `background: var(--bg-elevated); border-bottom: 1px solid var(--border-default); padding: 7px 10px; font-size: 11px; font-weight: 600; color: var(--text-muted); text-align: left;` (**sem `uppercase`**).
  - **Linhas (`tbody td`):** `padding: 8px 10px; border-bottom: 1px solid var(--border-subtle); font-size: 12.5px; color: var(--text-primary);`
  - **Hover:** `rgba(255, 255, 255, 0.02)` (dark) / `rgba(15, 23, 42, 0.02)` (light).
  - **Linha selecionada:** `rgba(124, 58, 237, 0.05)` (destaque discreto).

---

## 8. Modais (Padrão Jira 2 Colunas)
- **Dimensões:** `width: min(1080px, 95vw); height: min(680px, calc(100vh - 48px));`
- **Estrutura:**
  - **Cabeçalho:** breadcrumb à esquerda (`Ícone + Código / Título`), ações compactas à direita (ex.: cadeado de bloqueio, lixeira, fechar `X`).
  - **Corpo em 2 colunas (`grid-template-columns: minmax(0, 1.55fr) 360px`):**
    - Coluna esquerda e coluna direita têm **rolagem vertical independente** (`overflow-y: auto`), mantendo altura fixa sem espaços vazios sobrando.
  - **Coluna direita:** blocos em acordeão (`.cartao-acordeao`) com grid de propriedades `label | valor`.
  - **Rodapé (quando formulário):** mensagem de status/dica à esquerda; botões `Cancelar` (secundário) e ação principal (primário) à direita.
- **Comportamento:** fecha ao clicar fora do modal ou pressionar `ESC`.

---

## 9. Responsividade (Desktops e Notebooks)
- Foco principal em **computadores e notebooks** (`1024px` até `1920px+`):
  - **Sidebar:** `232px` em monitores largos, `216px` em `<= 1440px`, `204px` em `<= 1280px` e recolhível para `64px`.
  - **Grids de configuração:** `2×2` (`repeat(2, minmax(0, 1fr))`) para manter equilíbrio visual tanto em `1280px` quanto em `1920px`.
  - **Altura reduzida (`max-height: 780px`, comum em notebooks `1366×768` e `1280×720`):** modais ajustam para `height: calc(100vh - 24px)` preservando a rolagem interna das colunas.
  - **Segurança de largura:** `min-width: 0` em containers flex/grid e `overflow-x: auto` em wrappers de tabelas.
