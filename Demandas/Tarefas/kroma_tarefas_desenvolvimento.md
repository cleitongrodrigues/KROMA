# KROMA — Plano de Tarefas Passo a Passo (.NET + Next.js + PostgreSQL)

Backlog quebrado em **tarefas pequenas, simples e progressivas**, pensado para evoluir passo a passo sem travar: primeiro ambiente, depois **tabelas independentes (sem relacionamento)** com CRUD básico, depois tabelas com FK, depois autenticação e proteção de rotas, e só então as telas e integrações avançadas.

> [!TIP]
> Este arquivo já está no formato compatível com o botão **Importar .md** do próprio KROMA.

---

## Fase 1 — Ambiente e Fundação

### Tarefa 01 — Criar estrutura inicial do repositório (.NET + Next.js)
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Criar as pastas `backend/` (ASP.NET Core Web API) e `frontend/` (Next.js App Router + TypeScript).
- **O que fazer:**
  - Analisar a estrutura de pastas padrão de uma Web API .NET e de um projeto Next.js App Router;
  - Criar solução `.NET` com projeto `Kroma.Api`;
  - Criar projeto `Next.js` com TypeScript em `frontend/`;
  - Adicionar `.gitignore` e `.env.example`.
- **Critério de aceite:** `dotnet run` sobe a API localmente e `npm run dev` sobe o Next.js sem erros.

### Tarefa 02 — Subir PostgreSQL no Docker e testar conexão
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Ter o banco PostgreSQL rodando localmente de forma padronizada para toda a equipe.
- **O que fazer:**
  - Criar `docker-compose.yml` com serviço `postgres:16` e volume persistente;
  - Configurar `ConnectionStrings:DefaultConnection` no `appsettings.Development.json`;
  - Testar conexão via DBeaver ou pgAdmin.
- **Critério de aceite:** `docker compose up -d` sobe o PostgreSQL e conecta com sucesso.

### Tarefa 03 — Configurar EF Core, Npgsql e conversor global para colunas SN_
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Preparar o `KromaDbContext` para trabalhar com migrations no PostgreSQL seguindo `Demandas/BancoDeDados/modelagem_postgresql.md`.
- **O que fazer:**
  - Analisar como funciona `ValueConverter` no EF Core para mapear `bool` em `CHAR(1)` (`'S'`/`'N'`);
  - Instalar pacotes `Npgsql.EntityFrameworkCore.PostgreSQL` e `Microsoft.EntityFrameworkCore.Design`;
  - Criar `KromaDbContext` e registrar no `Program.cs`;
  - Configurar `ValueConverter<bool, string>` para mapear `bool` em `CHAR(1)` (`'S'` / `'N'`) nas colunas `SN_*`.
- **Critério de aceite:** Projeto compila e `dotnet ef migrations list` executa sem erros.

### Tarefa 04 — Configurar Swagger, CORS e endpoint /health
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Facilitar os testes dos endpoints pelo navegador e permitir chamadas do Next.js.
- **O que fazer:**
  - Ativar Swagger/OpenAPI na API;
  - Configurar política de CORS liberando `http://localhost:3000`;
  - Criar endpoint `GET /health` validando se o PostgreSQL está acessível.
- **Critério de aceite:** `/swagger` abre no navegador e `GET /health` retorna `200 OK`.

---

## Fase 2 — Tabelas Independentes (Sem FK) — Entidades, Migration Única e CRUD

### Tarefa 05 — Criar entidade e configuração de PLANOS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Modelar a entidade `Plano` e seu mapeamento EF Core para a tabela `PLANOS`.
- **O que fazer:**
  - Criar entidade `Plano` (`ID_Plano`, `CD_Plano`, `NM_Plano`, `VL_Mensalidade`, `NR_LimiteUsuarios`, `NR_LimiteProjetos`, `SN_Ativo`);
  - Criar `IEntityTypeConfiguration<Plano>` com `CHECK (SN_Ativo IN ('S','N'))` e registrar o `DbSet<Plano>` no `KromaDbContext`.
- **Critério de aceite:** Entidade e configuração compilando sem erros.

### Tarefa 06 — Criar entidade e configuração de PERFIS_ACESSO
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Modelar a entidade `PerfilAcesso` e o seed inicial dos 4 níveis padrão (`master`, `admin`, `member`, `viewer`).
- **O que fazer:**
  - Criar entidade `PerfilAcesso` (`ID_Perfil`, `CD_Perfil`, `NM_Perfil`, `DS_Perfil`, `SN_Sistema`, `SN_Ativo`);
  - Criar `IEntityTypeConfiguration<PerfilAcesso>` com seed inicial e registrar no `KromaDbContext`.
- **Critério de aceite:** Entidade, configuração e seed compilando sem erros.

### Tarefa 07 — Criar entidade e configuração de PERMISSOES
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Modelar a entidade `Permissao` para controle granular de acesso às rotas e ações.
- **O que fazer:**
  - Criar entidade `Permissao` (`ID_Permissao`, `CD_Permissao`, `NM_Permissao`, `NM_Modulo`);
  - Criar `IEntityTypeConfiguration<Permissao>` com índice único em `CD_Permissao` e registrar no `KromaDbContext`.
- **Critério de aceite:** Entidade e configuração compilando sem erros.

### Tarefa 08 — Gerar e aplicar migration das tabelas base (PLANOS, PERFIS_ACESSO e PERMISSOES)
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Consolidar as 3 tabelas independentes em uma única migration limpa no PostgreSQL.
- **O que fazer:**
  - Executar `dotnet ef migrations add CriarTabelasBase`;
  - Conferir o arquivo gerado (nomes das tabelas, colunas `SN_` como `CHAR(1)` e constraints);
  - Aplicar no banco com `dotnet ef database update`.
- **Critério de aceite:** Tabelas `PLANOS`, `PERFIS_ACESSO` (com os 4 perfis) e `PERMISSOES` criadas no PostgreSQL em uma única migration.

### Tarefa 09 — Criar endpoints CRUD de PLANOS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar, listar, editar e inativar planos via API.
- **O que fazer:**
  - Criar `POST /api/planos` para cadastrar um plano;
  - Criar `GET /api/planos` e `GET /api/planos/{id}`;
  - Criar `PUT /api/planos/{id}` para editar e `PATCH /api/planos/{id}/inativar` (`SN_Ativo = 'N'`).
- **Critério de aceite:** Todos os endpoints testados no Swagger gravando e lendo do PostgreSQL.

### Tarefa 10 — Criar endpoints CRUD de PERFIS_ACESSO
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir gerenciar perfis de acesso pela API.
- **O que fazer:**
  - Criar `POST /api/perfis` para cadastrar novo perfil;
  - Criar `GET /api/perfis` e `GET /api/perfis/{id}`;
  - Criar `PUT /api/perfis/{id}` e `PATCH /api/perfis/{id}/inativar` (bloqueando inativação se `SN_Sistema = 'S'`).
- **Critério de aceite:** CRUD funcionando no Swagger respeitando a proteção de perfis de sistema.

### Tarefa 11 — Criar endpoints CRUD de PERMISSOES
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar, listar, editar e remover permissões do sistema.
- **O que fazer:**
  - Criar `POST /api/permissoes` para cadastrar permissão (ex.: `projeto.configurar`, `tarefa.excluir`);
  - Criar `GET /api/permissoes` com filtro opcional por módulo;
  - Criar `PUT /api/permissoes/{id}` e `DELETE /api/permissoes/{id}`.
- **Critério de aceite:** CRUD de permissões validado ponta a ponta pelo Swagger.

### Tarefa 12 — Criar tabela PERFIS_PERMISSOES e endpoints de vínculo
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Relacionar quais permissões pertencem a cada perfil de acesso.
- **O que fazer:**
  - Criar entidade e migration `PERFIS_PERMISSOES` (`ID_Perfil`, `ID_Permissao`);
  - Criar `POST /api/perfis/{id}/permissoes` para vincular permissões ao perfil;
  - Criar `DELETE /api/perfis/{id}/permissoes/{permissaoId}` e `GET /api/perfis/{id}/permissoes`.
- **Critério de aceite:** É possível consultar e alterar a lista de permissões de qualquer perfil.

---

## Fase 3 — Organizações (Empresas) e Usuários

### Tarefa 13 — Criar entidades e configurations de EMPRESAS e USUARIOS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Modelar `Empresa` (ligada a `PLANOS`) e `Usuario` (ligada a `EMPRESAS` e `PERFIS_ACESSO`) no EF Core.
- **O que fazer:**
  - Criar entidade e configuration de `EMPRESAS` (`ID_Empresa`, `NM_Empresa`, `ID_Plano`, `CD_Status`, `DT_FimTrial`, `DT_Vencimento`, `SN_Ativo`, `DT_Criacao`);
  - Criar entidade e configuration de `USUARIOS` (`ID_Usuario`, `ID_Empresa`, `ID_Perfil`, `NM_Usuario`, `DS_Email`, `TX_SenhaHash`, `CD_Iniciais`, `NM_Cargo`, `CD_GitHubId`, `NM_GitHubUsername`, `TX_TokenGitHub`, `URL_Avatar`, `SN_Ativo`, `DT_Criacao`) com índices únicos em `DS_Email` e `CD_GitHubId`.
- **Critério de aceite:** Entidades e configurations compilando sem erros.

### Tarefa 14 — Gerar e aplicar migration de EMPRESAS e USUARIOS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Criar as tabelas `EMPRESAS` e `USUARIOS` em uma única migration no PostgreSQL.
- **O que fazer:**
  - Executar `dotnet ef migrations add CriarEmpresasEUsuarios`;
  - Conferir FKs e constraints `SN_` e aplicar com `dotnet ef database update`.
- **Critério de aceite:** Tabelas `EMPRESAS` e `USUARIOS` criadas no PostgreSQL com FKs válidas.

### Tarefa 15 — Criar endpoints CRUD de EMPRESAS
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar e gerenciar contas/organizações clientes.
- **O que fazer:**
  - Criar `POST /api/empresas` e `GET /api/empresas`;
  - Criar `PUT /api/empresas/{id}` (alterar plano, vencimento e status);
  - Criar `PATCH /api/empresas/{id}/status` para ativar ou suspender conta.
- **Critério de aceite:** CRUD de empresas funcionando no Swagger.

### Tarefa 16 — Criar endpoints CRUD de USUARIOS (com hash de senha)
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Permitir cadastrar, listar, editar e inativar usuários com senha criptografada.
- **O que fazer:**
  - Criar `POST /api/usuarios` gerando hash seguro de senha (BCrypt ou ASP.NET PasswordHasher);
  - Criar `GET /api/usuarios` e `GET /api/usuarios/{id}` (nunca retornar `TX_SenhaHash` ou `TX_TokenGitHub`);
  - Criar `PUT /api/usuarios/{id}` e `PATCH /api/usuarios/{id}/inativar`.
- **Critério de aceite:** Senha salva apenas como hash e DTO de resposta nunca expõe dados sensíveis.

### Tarefa 17 — Implementar upload de avatar do usuário
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** P
- **Objetivo:** Permitir que o usuário envie foto de perfil e salve em `URL_Avatar`.
- **O que fazer:**
  - Criar `POST /api/usuarios/me/avatar` aceitando imagens (`.png`, `.jpg`, `.webp`) com validação de tamanho;
  - Salvar arquivo em pasta estática local (ou storage) e atualizar `URL_Avatar`.
- **Critério de aceite:** Upload retorna a URL da foto e atualiza o perfil do usuário.

---

## Fase 4 — Autenticação, Sessão e Proteção de Rotas

### Tarefa 18 — Criar entidade e migration de REFRESH_TOKENS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Persistir refresh tokens para renovação de sessão e logout seguro.
- **O que fazer:**
  - Criar entidade `RefreshToken` (`ID_RefreshToken`, `ID_Usuario`, `TX_TokenHash`, `DT_Expiracao`, `SN_Revogado`, `DT_Criacao`);
  - Gerar e aplicar migration.
- **Critério de aceite:** Tabela `REFRESH_TOKENS` criada com FK para `USUARIOS`.

### Tarefa 19 — Implementar endpoint de Login (JWT + Refresh Token)
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Autenticar usuário por e-mail/usuário e senha emitindo JWT válido.
- **O que fazer:**
  - Analisar o fluxo de autenticação com JWT + Refresh Token e quais claims vão no token;
  - Configurar `JwtBearer` no `Program.cs` (incluindo botão Authorize no Swagger);
  - Criar `POST /api/auth/login` validando senha, `SN_Ativo = 'S'` e gerando JWT com claims (`sub`, `empresaId`, `perfil`, `permissoes`);
  - Gerar e salvar `RefreshToken` no banco.
- **Critério de aceite:** Login válido retorna token JWT aceito nas rotas protegidas do Swagger.

### Tarefa 20 — Implementar Refresh, Logout e /api/auth/me
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Completar o ciclo de sessão do usuário.
- **O que fazer:**
  - Criar `POST /api/auth/refresh` para renovar JWT;
  - Criar `POST /api/auth/logout` marcando `SN_Revogado = 'S'`;
  - Criar `GET /api/auth/me` retornando dados do usuário logado, perfil e permissões.
- **Critério de aceite:** Logout invalida o refresh token e `/api/auth/me` retorna os dados da sessão atual.

### Tarefa 21 — Proteger rotas da API por nível de acesso e permissões
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Garantir que cada rota só possa ser acessada por quem tem o nível ou permissão necessária.
- **O que fazer:**
  - Analisar quais rotas exigem nível `master`, `admin` ou permissão específica (`PERMISSOES`);
  - Criar Policies de autorização no ASP.NET Core baseadas em `PERFIS_ACESSO` (`master`, `admin`) e `PERMISSOES`;
  - Aplicar `[Authorize(Policy = "...")]` nos endpoints de `EMPRESAS`, `PLANOS`, `PERFIS_ACESSO`, `PERMISSOES` e `USUARIOS`;
  - Garantir isolamento por `ID_Empresa` nas consultas de usuários comuns.
- **Critério de aceite:** Usuário sem permissão recebe `403 Forbidden` e usuário não autenticado recebe `401 Unauthorized`.

### Tarefa 22 — Implementar login e vínculo com GitHub OAuth
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Permitir vincular a conta GitHub real do desenvolvedor (sem edição manual de username).
- **O que fazer:**
  - Analisar o fluxo OAuth do GitHub (Client ID, Client Secret, Callback URL e criptografia do token);
  - Criar `GET /api/auth/github/login` e `GET /api/auth/github/callback`;
  - Salvar `CD_GitHubId`, `NM_GitHubUsername` e `TX_TokenGitHub` criptografado (Data Protection).
- **Critério de aceite:** Usuário vincula sua conta GitHub via OAuth e o `@username` aparece automaticamente no perfil.

### Tarefa 23 — Criar tela de Login e proteção de rotas no Next.js
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Conectar o front-end Next.js à autenticação real da API .NET.
- **O que fazer:**
  - Criar cliente HTTP tipado com envio automático de token/cookie;
  - Construir tela `/login` (usuário/e-mail + senha) e tela de Perfil do Usuário;
  - Configurar middleware/guard redirecionando usuários deslogados para `/login` e bloqueando rotas sem permissão.
- **Critério de aceite:** Login, persistência ao dar F5 e logout funcionando no Next.js.

---

## Fase 5 — Projetos, Membros e Catálogos Dinâmicos

### Tarefa 24 — Criar entidade, migration e CRUD de PROJETOS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Permitir criar, listar, editar e inativar projetos dentro do empresa.
- **O que fazer:**
  - Criar entidade `Projeto` + migration (`PROJETOS` com `CD_Sigla`, `CD_PrefixoTarefa`, `NR_UltimaSequencia`, `CD_Gradiente`, `SN_CiclosAtivos`);
  - Criar endpoints `GET/POST/PUT/DELETE` em `/api/projetos`.
- **Critério de aceite:** CRUD de projetos funcionando e filtrando pelo `ID_Empresa` do usuário.

### Tarefa 25 — Criar entidade, migration e CRUD de PROJETOS_MEMBROS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Controlar quais usuários participam de cada projeto e quem tem permissão de push no GitHub.
- **O que fazer:**
  - Criar entidade `ProjetoMembro` + migration (`PROJETOS_MEMBROS` com `CD_PapelProjeto` e `SN_ColaboradorRepo`);
  - Criar endpoints para adicionar, listar, atualizar papel/colaborador e remover membros do projeto.
- **Critério de aceite:** Usuário só vê na tela inicial os projetos em que está vinculado.

### Tarefa 26 — Construir Tela de Seleção de Projetos (estilo Netflix) no Next.js
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Exibir os projetos do usuário logado logo após o login, com opção de criar novo projeto.
- **O que fazer:**
  - Listar projetos vindos de `GET /api/projetos` com cards estilizados (`CD_Gradiente`, `CD_Sigla`);
  - Permitir criar novo projeto e entrar no workspace do projeto selecionado.
- **Critério de aceite:** Fluxo Login → Seleção de Projeto → Quadro funcionando com dados reais.

### Tarefa 27 — Criar entidades e migration única de Catálogos (Tipos, Prioridades e Estimativas)
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Criar as 3 tabelas de catálogo (`TIPOS_TAREFA`, `PRIORIDADES_TAREFA`, `ESTIMATIVAS_TAREFA`) em uma única migration.
- **O que fazer:**
  - Criar as 3 entidades e configurations vinculadas a `PROJETOS`;
  - Gerar e aplicar migration `CriarCatalogosProjeto` + seed padrão ao criar novo projeto.
- **Critério de aceite:** Tabelas criadas no PostgreSQL e seed padrão funcionando.

### Tarefa 28 — Criar endpoints CRUD de TIPOS_TAREFA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar, editar e inativar tipos de demanda por projeto.
- **O que fazer:**
  - Criar `GET/POST/PUT/DELETE` em `/api/projetos/{id}/tipos`.
- **Critério de aceite:** CRUD de tipos validado no Swagger.

### Tarefa 29 — Criar endpoints CRUD de PRIORIDADES_TAREFA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar, editar e inativar prioridades por projeto.
- **O que fazer:**
  - Criar `GET/POST/PUT/DELETE` em `/api/projetos/{id}/prioridades`.
- **Critério de aceite:** CRUD de prioridades validado no Swagger.

### Tarefa 30 — Criar endpoints CRUD de ESTIMATIVAS_TAREFA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar, editar e inativar tamanhos/estimativas por projeto.
- **O que fazer:**
  - Criar `GET/POST/PUT/DELETE` em `/api/projetos/{id}/estimativas`.
- **Critério de aceite:** CRUD de estimativas validado no Swagger.

### Tarefa 31 — Criar entidade, migration e CRUD de COLUNAS_QUADRO
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** P
- **Objetivo:** Gerenciar as colunas personalizáveis do Kanban (ordem, cor e limite WIP).
- **O que fazer:**
  - Criar entidade `ColunaQuadro` + migration + seed padrão (`Backlog`, `A Fazer`, `Em Desenvolvimento`, `Code Review`, `Em Teste`, `Concluído`);
  - Criar endpoints CRUD, reordenação e exclusão segura migrando tarefas para outra coluna.
- **Critério de aceite:** Colunas criadas, renomeadas, reordenadas e excluídas sem perder tarefas.

### Tarefa 32 — Criar entidade, migration e CRUD de CICLOS (Sprints)
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Gerenciar sprints opcionais por projeto.
- **O que fazer:**
  - Criar entidade `Ciclo` + migration (`CICLOS`);
  - Criar endpoints CRUD e `POST /api/projetos/{id}/ciclos/{cicloId}/ativar` (mantendo apenas 1 ciclo ativo).
- **Critério de aceite:** Criação, edição, ativação e exclusão de sprints funcionando via API.

### Tarefa 33 — Criar entidade, migration e endpoints de CONFIGURACOES_REFINAMENTO
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Armazenar os critérios da trava de refinamento do Backlog por projeto.
- **O que fazer:**
  - Criar entidade `ConfiguracaoRefinamento` + migration (`CONFIGURACOES_REFINAMENTO` com flags `SN_*`);
  - Criar `GET/PUT /api/projetos/{id}/refinamento`.
- **Critério de aceite:** Critérios salvam e carregam corretamente por projeto.

---

## Fase 6 — Core de Tarefas, Subtarefas e Quadro Kanban

### Tarefa 34 — Criar entidade e migration de TAREFAS e CHECKLIST_ITENS
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Modelar a tabela central `TAREFAS` (com `ID_TarefaPai`, Dev, Reviewer, QA e bloqueio) e `CHECKLIST_ITENS`.
- **O que fazer:**
  - Criar entidades `Tarefa` e `ChecklistItem` seguindo `modelagem_postgresql.md`;
  - Configurar índice único `(ID_Projeto, CD_Tarefa)` e FK recursiva `ID_TarefaPai`;
  - Gerar e aplicar migration.
- **Critério de aceite:** Tabelas `TAREFAS` e `CHECKLIST_ITENS` criadas com todos os relacionamentos.

### Tarefa 35 — Criar endpoints CRUD de TAREFAS e gerador de código sequencial
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Criar, listar (com filtros), editar e excluir tarefas gerando `KRM-001`, `KRM-002` automaticamente.
- **O que fazer:**
  - Analisar como evitar código duplicado (`KRM-001`) usando transação no PostgreSQL;
  - Implementar incremento seguro de `NR_UltimaSequencia` em `PROJETOS` dentro de transação;
  - Criar `GET/POST/PUT/DELETE /api/projetos/{id}/tarefas` com suporte a filtros (busca, tipo, prioridade, responsável, ciclo);
  - Criar endpoints CRUD de `CHECKLIST_ITENS`.
- **Critério de aceite:** Duas criações simultâneas nunca geram o mesmo `CD_Tarefa`.

### Tarefa 36 — Implementar movimentação no quadro e Trava de Refinamento
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Permitir mover/reordenar cards entre colunas validando os critérios da trava do Backlog.
- **O que fazer:**
  - Criar `PATCH /api/tarefas/{id}/mover` (`ID_Coluna`, `NR_Ordem`);
  - Validar `CONFIGURACOES_REFINAMENTO` ao sair do Backlog retornando `422` com a lista de pendências se faltar algo.
- **Critério de aceite:** Movimentação bloqueada com mensagem clara quando falta critério obrigatório.

### Tarefa 37 — Implementar bloqueio de card e subtarefas hierárquicas
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir bloquear/desbloquear cards e gerenciar subtarefas filhas (`ID_TarefaPai`).
- **O que fazer:**
  - Criar `POST/DELETE /api/tarefas/{id}/bloqueio` (`SN_Bloqueado`, `CD_CategoriaBloqueio`, `DS_MotivoBloqueio`);
  - Criar `POST /api/tarefas/{id}/subtarefas` e retornar subtarefas filhas no detalhe da tarefa pai.
- **Critério de aceite:** Subtarefas aparecem vinculadas ao pai e bloqueio persiste corretamente.

### Tarefa 38 — Implementar importação de tarefas via Markdown (.md) em lote
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Permitir importar um arquivo `.md` criando todas as tarefas e checklists em uma única operação.
- **O que fazer:**
  - Criar `POST /api/projetos/{id}/tarefas/lote` salvando múltiplas tarefas + checklists em uma transação;
  - Portar o parser de `.md` e o modal **Importar Markdown (.md)** para o Next.js.
- **Critério de aceite:** Importar um `.md` cria todas as tarefas selecionadas com códigos sequenciais no banco.

### Tarefa 39 — Construir Quadro Kanban no Next.js
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Migrar o Quadro Kanban do `Prototipo/` consumindo a API real.
- **O que fazer:**
  - Renderizar colunas e cards vindos da API com drag-and-drop, modo compacto e criação rápida;
  - Conectar barra de filtros globais.
- **Critério de aceite:** Movimentação de cards e filtros funcionando com persistência no PostgreSQL.

### Tarefa 40 — Construir Visão em Lista no Next.js
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Migrar a aba **Visão em Lista** com edição inline e ações em lote.
- **O que fazer:**
  - Exibir tarefas em lista agrupada/filtrada com seleção múltipla;
  - Conectar ações em lote (mover coluna, trocar responsável/sprint, excluir).
- **Critério de aceite:** Visão em Lista e ações em lote funcionando com a API.

### Tarefa 41 — Construir Aba Backlog no Next.js
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Migrar a aba **Backlog** com priorização por arraste e vínculo rápido a ciclos/sprints.
- **O que fazer:**
  - Exibir demandas do Backlog e A Fazer com drag-and-drop de prioridade;
  - Permitir promover demandas e atribuir sprint rapidamente.
- **Critério de aceite:** Reordenação e planejamento de backlog salvando no banco.

### Tarefa 42 — Construir Modal de Detalhes da Tarefa (propriedades e edição) no Next.js
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Migrar o modal de 2 colunas estilo Jira com edição de título, descrição e propriedades.
- **O que fazer:**
  - Conectar edição de título, descrição, Dev, Reviewer, QA, Tipo, Prioridade, Estimativa, Sprint e Data de entrega;
  - Conectar modal de confirmação de exclusão e toasts de feedback.
- **Critério de aceite:** Todas as propriedades do card salvam na API e atualizam o quadro.

### Tarefa 43 — Integrar Subtarefas Hierárquicas e Bloqueio no Modal de Detalhes
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Conectar a tabela de subtarefas estilo Jira e o botão de cadeado (bloqueio) à API.
- **O que fazer:**
  - Exibir tabela de subtarefas com prioridade, responsável editável inline, status e clique para abrir o card filho;
  - Conectar cadeado de bloqueio/desbloqueio no cabeçalho do modal.
- **Critério de aceite:** Navegação pai/filho e bloqueio de card funcionando ponta a ponta.

---

## Fase 7 — Colaboração: Comentários, Histórico e Notificações

### Tarefa 44 — Criar entidade, migration e CRUD de COMENTARIOS_TAREFA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir comentários nos cards com janela de tempo limite para edição e exclusão.
- **O que fazer:**
  - Criar entidade `ComentarioTarefa` + migration (`COMENTARIOS_TAREFA` com `DT_EditavelAte`);
  - Criar `GET/POST/PUT/DELETE /api/tarefas/{id}/comentarios` validando autor e `NOW() <= DT_EditavelAte`.
- **Critério de aceite:** Comentários fora da janela de tempo retornam `403` ao tentar editar/excluir.

### Tarefa 45 — Criar entidade e registro automático de ATIVIDADES_TAREFA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Registrar automaticamente o histórico de ações em cada card.
- **O que fazer:**
  - Criar entidade `AtividadeTarefa` + migration (`ATIVIDADES_TAREFA`);
  - Gravar registros ao criar, mover, bloquear, comentar, vincular branch ou abrir PR;
  - Criar `GET /api/tarefas/{id}/atividades`.
- **Critério de aceite:** Aba Histórico do card exibe a linha do tempo real de eventos.

### Tarefa 46 — Criar entidade, migration e endpoints de NOTIFICACOES
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Entregar a central de notificações do usuário.
- **O que fazer:**
  - Criar entidade `Notificacao` + migration (`NOTIFICACOES` com `SN_Lida`);
  - Criar `GET /api/notificacoes`, `PATCH /api/notificacoes/{id}/ler` e `POST /api/notificacoes/ler-todas`;
  - Conectar o sino de notificações no topo do Next.js.
- **Critério de aceite:** Notificações aparecem no topo com contador de não lidas e podem ser marcadas como lidas.

---

## Fase 8 — QA & Casos de Teste

### Tarefa 47 — Criar entidades e migrations do módulo de QA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Criar as tabelas `CASOS_TESTE`, `PASSOS_TESTE`, `EXECUCOES_TESTE`, `EXECUCOES_PASSOS_TESTE` e `EVIDENCIAS_TESTE`.
- **O que fazer:**
  - Criar as 5 entidades e configurations conforme `modelagem_postgresql.md`;
  - Gerar e aplicar migration no PostgreSQL.
- **Critério de aceite:** Todas as tabelas de QA criadas com chaves estrangeiras íntegras.

### Tarefa 48 — Criar endpoints CRUD de Casos de Teste e Passos
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir cadastrar, editar e remover cenários de teste e seus passos.
- **O que fazer:**
  - Criar `GET/POST/PUT/DELETE` de `CASOS_TESTE` vinculados a uma tarefa;
  - Criar gerenciamento de `PASSOS_TESTE` ordenados.
- **Critério de aceite:** CRUD de casos de teste e passos validado no Swagger.

### Tarefa 49 — Criar endpoints de Execução de Teste (passo a passo + evidências)
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Registrar execuções de QA com resultado por passo e upload de evidências.
- **O que fazer:**
  - Analisar os estados de execução de teste (`pass`, `fail`, `impeded`, `na`) e onde salvar os arquivos de evidência;
  - Criar `POST /api/casos-teste/{id}/execucoes` salvando `EXECUCOES_TESTE` e `EXECUCOES_PASSOS_TESTE`;
  - Criar upload/vínculo de `EVIDENCIAS_TESTE`.
- **Critério de aceite:** Execuções e evidências gravadas corretamente no PostgreSQL.

### Tarefa 50 — Implementar abertura de Bug vinculado e Trava de QA
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Permitir abrir bug a partir de uma falha de teste e bloquear conclusão com testes pendentes/falhos.
- **O que fazer:**
  - Criar `POST /api/casos-teste/{id}/abrir-bug` gerando tarefa do tipo Bug com `ID_CasoTesteOrigem`;
  - Aplicar regra de trava de QA ao mover card da raia de teste para Concluído.
- **Critério de aceite:** Bug nasce vinculado ao caso de teste e trava impede concluir card com teste falho.

### Tarefa 51 — Integrar seção de Casos de Teste e QA no Next.js
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Conectar a interface de QA no modal do card e o indicador de testes na raia de teste.
- **O que fazer:**
  - Conectar seletor de QA (com aviso quando QA = Dev) e seção **Casos de teste** à API;
  - Exibir badge de origem do bug (`foundIn`) e resumo de testes nos cards da raia de teste.
- **Critério de aceite:** QA executa testes e abre bugs vinculados diretamente pelo front-end.

---

## Fase 9 — Integração Real com GitHub

### Tarefa 52 — Criar entidades e CRUD de CONFIGURACOES_GITHUB e REGRAS_AUTOMACAO
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** P
- **Objetivo:** Persistir configuração do repositório conectado e regras automáticas de movimentação.
- **O que fazer:**
  - Criar entidades e migrations de `CONFIGURACOES_GITHUB`, `REGRAS_AUTOMACAO` e `LOGS_WEBHOOK`;
  - Criar endpoints `GET/PUT` de configuração GitHub e CRUD de regras de automação.
- **Critério de aceite:** Configurações e regras salvam no PostgreSQL por projeto.

### Tarefa 53 — Listar branches do GitHub e vincular branch externa
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Consultar branches reais do repositório via API do GitHub (Octokit) e vincular ao card.
- **O que fazer:**
  - Analisar a documentação do Octokit.NET para listar branches e criar refs no GitHub;
  - Criar `GET /api/projetos/{id}/github/branches?q=...` retornando branches do repositório;
  - Criar `POST /api/tarefas/{id}/branch/vincular` para vincular branch externa selecionada.
- **Critério de aceite:** Seletor de branch externa no modal lista as branches reais do GitHub.

### Tarefa 54 — Criar branch no GitHub validando permissão de colaborador
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Criar branch automaticamente no GitHub quando o usuário logado tiver `SN_ColaboradorRepo = 'S'`.
- **O que fazer:**
  - Criar `POST /api/tarefas/{id}/branch/criar` validando conta GitHub vinculada e permissão de colaborador;
  - Criar a ref no GitHub via Octokit, salvar `NM_Branch` e disparar regra de automação.
- **Critério de aceite:** Colaborador cria branch pelo KROMA; não-colaborador recebe aviso amigável sugerindo vínculo externo.

### Tarefa 55 — Criar entidades e endpoint de abertura de Pull Request principal
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Abrir Pull Requests (com suporte a Draft e Assinatura) no GitHub a partir do card.
- **O que fazer:**
  - Criar entidades e migration de `PULL_REQUESTS` e `PULL_REQUESTS_REPLICADOS`;
  - Criar `POST /api/tarefas/{id}/pull-requests` abrindo o PR principal no GitHub com título, descrição, reviewer, draft e `Signed-off-by`.
- **Critério de aceite:** PR real aberto no GitHub e salvo em `PULL_REQUESTS`.

### Tarefa 56 — Implementar replicação de PR via Cherry-pick em múltiplas branches
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Permitir replicar automaticamente o PR em outras branches selecionadas (ex.: `develop`, `homol`).
- **O que fazer:**
  - Estender o serviço de PR para criar os PRs replicados nas branches marcadas;
  - Persistir cada réplica em `PULL_REQUESTS_REPLICADOS`.
- **Critério de aceite:** PRs replicados aparecem no GitHub e vinculados ao card no KROMA.

### Tarefa 57 — Implementar Webhook real do GitHub (HMAC + Automações)
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Receber eventos reais do GitHub e mover cards automaticamente conforme as regras do projeto.
- **O que fazer:**
  - Analisar como validar a assinatura `X-Hub-Signature-256` (HMAC-SHA256) enviada pelo GitHub;
  - Criar `POST /api/webhooks/github/{projetoId}` validando assinatura `X-Hub-Signature-256`;
  - Processar eventos de branch, PR aberto, aprovado, alterações solicitadas e mergeado, gravando em `LOGS_WEBHOOK`.
- **Critério de aceite:** Merge de PR no GitHub move o card automaticamente no KROMA e registra no log.

### Tarefa 58 — Construir Aba Automações & GitHub e Modal de Abrir PR no Next.js
- **Tipo:** Feature
- **Prioridade:** Média
- **Estimativa:** M
- **Objetivo:** Conectar a aba de Automações/GitHub e o modal de PR (com grid de cherry-pick) à API real.
- **O que fazer:**
  - Integrar conexão de repositório, regras de automação e logs de webhook;
  - Integrar modal **Abrir Pull Request** e seletor de branch externa.
- **Critério de aceite:** Fluxo completo Branch → PR → Webhook funcionando ponta a ponta na interface.

---

## Fase 10 — Métricas, Admin, SaaS e Publicação

### Tarefa 59 — Implementar API e Aba de Métricas de Engenharia
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Exibir indicadores de progresso, carga por dev, WIP e PRs abertos por projeto ou ciclo.
- **O que fazer:**
  - Criar `GET /api/projetos/{id}/metricas?cicloId=...` com queries otimizadas no PostgreSQL;
  - Conectar a aba **Métricas** no Next.js.
- **Critério de aceite:** Dashboard carrega todos os indicadores reais com filtro por ciclo.

### Tarefa 60 — Construir Aba Configurações do Projeto e Backup JSON no Next.js
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Conectar identidade do projeto, trava de refinamento, membros, ciclos, catálogos e backup/restauração.
- **O que fazer:**
  - Integrar abas **Geral & Fluxo** e **Tipos, Prioridades & Estimativas** com a API;
  - Criar endpoints de exportação/importação JSON e limpeza segura de conteúdo do projeto.
- **Critério de aceite:** Todas as configurações salvam no PostgreSQL.

### Tarefa 61 — Construir Painel Admin e Auditoria (AUDITORIA_ADMIN)
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Entregar gestão de usuários, perfis, projetos e logs administrativos para perfil `admin`/`master`.
- **O que fazer:**
  - Criar entidade, migration e endpoints de `AUDITORIA_ADMIN`;
  - Conectar a aba **Painel Admin** no Next.js protegida por permissão `admin.acessar`.
- **Critério de aceite:** Apenas `admin` e `master` acessam o painel e toda ação gera auditoria.

### Tarefa 62 — Construir Backoffice SaaS (Master)
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Permitir ao nível `master` gerenciar empresas, planos, status e vencimentos.
- **O que fazer:**
  - Conectar tela **Backoffice SaaS** aos endpoints de `EMPRESAS` e `PLANOS` protegidos por `master`.
- **Critério de aceite:** Apenas `master` visualiza e gerencia contas clientes e planos.

### Tarefa 63 — Implementar atualizações em tempo real com SignalR
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Refletir movimentações de cards, comentários e webhooks ao vivo entre usuários sem precisar dar F5.
- **O que fazer:**
  - Analisar como funcionam Hubs e Grupos (`ID_Projeto`) no ASP.NET Core SignalR;
  - Criar `ProjectBoardHub` no ASP.NET Core SignalR com grupos por `ID_Projeto`;
  - Conectar cliente SignalR no Next.js atualizando o quadro e notificações em tempo real.
- **Critério de aceite:** Alterações feitas em uma aba aparecem instantaneamente na outra.

### Tarefa 64 — Configurar CI/CD e Publicação em Produção
- **Tipo:** Feature
- **Prioridade:** Baixa
- **Estimativa:** M
- **Objetivo:** Automatizar build/validação e publicar o sistema completo em produção.
- **O que fazer:**
  - Configurar GitHub Actions validando `dotnet build` e `npm run build` a cada PR;
  - Publicar Next.js (Vercel), API .NET e PostgreSQL gerenciado com variáveis de ambiente e webhooks HTTPS.
- **Critério de aceite:** Sistema publicado em HTTPS com banco PostgreSQL e webhooks do GitHub ativos.
