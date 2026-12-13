# KROMA — Modelagem de Banco de Dados (PostgreSQL)

Documento oficial de nomenclatura, tipos e modelagem relacional do **KROMA** em **PostgreSQL** (consumido pelo back-end **.NET** via **EF Core + Npgsql**).

---

## 1. Padrão de Nomenclatura

### Tabelas
- Em **português**, no **plural** e em **MAIÚSCULAS** (separadas por `_` quando compostas):
  - Exemplos: `USUARIOS`, `PROJETOS`, `TAREFAS`, `CASOS_TESTE`, `PULL_REQUESTS`, `EMPRESAS`.
- *Nota PostgreSQL / EF Core:* no PostgreSQL, identificadores sem aspas são convertidos para minúsculas; para manter exatamente o padrão visual (`USUARIOS`, `ID_Usuario`, `SN_Ativo`), configurar o mapeamento explícito nas classes `IEntityTypeConfiguration<T>` do EF Core (`HasName` / `HasColumnName`).

### Prefixos de Colunas
| Prefixo | Uso | Tipo PostgreSQL padrão | Exemplo |
| --- | --- | --- | --- |
| `ID_` | Chave primária ou estrangeira | `BIGINT` (`GENERATED ALWAYS AS IDENTITY`) | `ID_Usuario`, `ID_Projeto` |
| `NM_` | Nome curto / título / identificador textual | `VARCHAR(120..200)` | `NM_Usuario`, `NM_Projeto`, `NM_Branch` |
| `DS_` | Descrição ou texto explicativo | `VARCHAR(500)` ou `TEXT` | `DS_Tarefa`, `DS_MotivoBloqueio` |
| `CD_` | Código, sigla, status ou chave legível | `VARCHAR(30..60)` | `CD_Tarefa`, `CD_Status`, `CD_Sigla` |
| `DT_` | Data ou data/hora com fuso | `TIMESTAMPTZ` ou `DATE` | `DT_Criacao`, `DT_Entrega` |
| `SN_` | Flag Sim/Não (`'S'` ou `'N'`) | `CHAR(1)` + `CHECK (col IN ('S','N'))` | `SN_Ativo`, `SN_Draft`, `SN_Bloqueado` |
| `NR_` | Número inteiro, sequência, ordem ou limite | `INTEGER` | `NR_Sequencia`, `NR_Ordem`, `NR_PullRequest` |
| `VL_` | Valor monetário ou decimal | `NUMERIC(10,2)` | `VL_Mensalidade` |
| `TX_` | Texto longo, JSON, hash ou token criptografado | `TEXT` | `TX_SenhaHash`, `TX_TokenGitHub` |
| `URL_` | Endereço/link | `VARCHAR(500)` | `URL_Avatar`, `URL_Webhook` |

### Constraints e Índices
- Chave primária: `PK_<TABELA>`
- Chave estrangeira: `FK_<TABELA>_<TABELA_ORIGEM>`
- Índice único: `UQ_<TABELA>_<COLUNAS>`
- Índice de busca: `IX_<TABELA>_<COLUNAS>`
- Check constraint: `CK_<TABELA>_<COLUNA>` (obrigatório em toda coluna `SN_` validando `IN ('S', 'N')`)

---

## 2. SaaS, Planos e Usuários

### `PLANOS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Plano` | `BIGINT` | `PK`, Identity | Identificador do plano |
| `CD_Plano` | `VARCHAR(30)` | `NOT NULL`, `UQ` | `free`, `pro`, `enterprise` |
| `NM_Plano` | `VARCHAR(80)` | `NOT NULL` | Nome exibido do plano |
| `VL_Mensalidade` | `NUMERIC(10,2)` | `NOT NULL` | Valor mensal |
| `NR_LimiteUsuarios` | `INTEGER` | `NOT NULL` | Limite de assentos |
| `NR_LimiteProjetos` | `INTEGER` | `NOT NULL` | Limite de projetos |
| `SN_Ativo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Plano ativo (`S`/`N`) |

### `EMPRESAS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Empresa` | `BIGINT` | `PK`, Identity | Identificador da conta/empresa |
| `NM_Empresa` | `VARCHAR(150)` | `NOT NULL` | Nome da organização |
| `ID_Plano` | `BIGINT` | `FK -> PLANOS` | Plano contratado |
| `CD_Status` | `VARCHAR(20)` | `NOT NULL` | `active`, `trial`, `expiring`, `suspended` |
| `DT_FimTrial` | `TIMESTAMPTZ` | `NULL` | Data de encerramento do trial |
| `DT_Vencimento` | `DATE` | `NULL` | Próxima renovação/vencimento |
| `SN_Ativo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Conta ativa (`S`/`N`) |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Data de criação |

### `USUARIOS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Usuario` | `BIGINT` | `PK`, Identity | Identificador do usuário |
| `ID_Empresa` | `BIGINT` | `FK -> EMPRESAS` | Organização principal |
| `NM_Usuario` | `VARCHAR(150)` | `NOT NULL` | Nome completo |
| `DS_Email` | `VARCHAR(180)` | `NOT NULL`, `UQ` | E-mail de acesso |
| `TX_SenhaHash` | `TEXT` | `NULL` | Hash de senha (quando login local) |
| `CD_Iniciais` | `VARCHAR(4)` | `NOT NULL` | Iniciais do avatar |
| `ID_Perfil` | `BIGINT` | `FK -> PERFIS_ACESSO` | Nível de acesso global (`master`, `admin`, `member`, `viewer`) |
| `NM_Cargo` | `VARCHAR(100)` | `NULL` | Cargo/função na equipe |
| `CD_GitHubId` | `VARCHAR(60)` | `NULL`, `UQ` | ID do usuário no GitHub |
| `NM_GitHubUsername` | `VARCHAR(100)` | `NULL` | `@username` (vinculado via OAuth) |
| `TX_TokenGitHub` | `TEXT` | `NULL` | Access token criptografado |
| `URL_Avatar` | `VARCHAR(500)` | `NULL` | URL da foto de perfil |
| `SN_Ativo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Usuário ativo (`S`/`N`) |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Data de cadastro |

### `PERFIS_ACESSO`, `PERMISSOES` e `PERFIS_PERMISSOES` (RBAC)
- `PERFIS_ACESSO`: `ID_Perfil` (`PK`), `CD_Perfil` (`VARCHAR(30)`, `UQ` — `master`, `admin`, `member`, `viewer`), `NM_Perfil` (`VARCHAR(80)`), `DS_Perfil` (`VARCHAR(300)`), `SN_Sistema` (`CHAR(1)`, `DEFAULT 'S'`, `CK`), `SN_Ativo` (`CHAR(1)`, `DEFAULT 'S'`, `CK`).
- `PERMISSOES`: `ID_Permissao` (`PK`), `CD_Permissao` (`VARCHAR(80)`, `UQ` — ex.: `saas.gerenciar`, `admin.acessar`, `projeto.configurar`, `tarefa.criar`, `tarefa.excluir`, `qa.executar`, `pr.abrir`), `NM_Permissao` (`VARCHAR(120)`), `NM_Modulo` (`VARCHAR(60)`).
- `PERFIS_PERMISSOES`: `ID_Perfil` (`PK`, `FK -> PERFIS_ACESSO`), `ID_Permissao` (`PK`, `FK -> PERMISSOES`).

### `REFRESH_TOKENS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_RefreshToken` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Usuario` | `BIGINT` | `FK -> USUARIOS`, `IX` | Dono da sessão |
| `TX_TokenHash` | `TEXT` | `NOT NULL`, `UQ` | Hash do refresh token |
| `DT_Expiracao` | `TIMESTAMPTZ` | `NOT NULL` | Data de expiração |
| `SN_Revogado` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'N'`, `CK` | Token revogado (`S`/`N`) |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Emissão |

### `NOTIFICACOES`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Notificacao` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Usuario` | `BIGINT` | `FK -> USUARIOS`, `IX` | Destinatário |
| `CD_Tipo` | `VARCHAR(40)` | `NOT NULL` | Tipo do evento |
| `NM_Titulo` | `VARCHAR(180)` | `NOT NULL` | Título curto |
| `DS_Mensagem` | `VARCHAR(500)` | `NOT NULL` | Detalhe da notificação |
| `SN_Lida` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'N'`, `CK` | Já lida (`S`/`N`) |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Data/hora do evento |

### `AUDITORIA_ADMIN`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Auditoria` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_UsuarioAtor` | `BIGINT` | `FK -> USUARIOS` | Administrador que executou |
| `CD_Acao` | `VARCHAR(60)` | `NOT NULL` | Ação executada |
| `DS_Resumo` | `VARCHAR(500)` | `NOT NULL` | Descrição legível |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Data/hora |

---

## 3. Projetos, Membros e Catálogos Dinâmicos

### `PROJETOS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Projeto` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Empresa` | `BIGINT` | `FK -> EMPRESAS` | Organização dona |
| `NM_Projeto` | `VARCHAR(150)` | `NOT NULL` | Nome do projeto |
| `CD_Sigla` | `VARCHAR(10)` | `NOT NULL` | Sigla do ícone (ex.: `KM`) |
| `CD_PrefixoTarefa` | `VARCHAR(10)` | `NOT NULL` | Prefixo dos cards (ex.: `KRM`) |
| `NR_PaddingCodigo` | `INTEGER` | `NOT NULL`, `DEFAULT 3` | Zeros à esquerda no código |
| `NR_UltimaSequencia` | `INTEGER` | `NOT NULL`, `DEFAULT 0` | Contador atômico de tarefas |
| `NM_Categoria` | `VARCHAR(80)` | `NULL` | Domínio/categoria |
| `CD_Gradiente` | `VARCHAR(60)` | `NULL` | Gradiente do card na seleção de projetos |
| `SN_CiclosAtivos` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Usa Sprints/Ciclos (`S`/`N`) |
| `SN_Ativo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Projeto ativo (`S`/`N`) |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Data de criação |

### `PROJETOS_MEMBROS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Projeto` | `BIGINT` | `PK`, `FK -> PROJETOS` | Projeto |
| `ID_Usuario` | `BIGINT` | `PK`, `FK -> USUARIOS` | Membro |
| `CD_PapelProjeto` | `VARCHAR(30)` | `NOT NULL` | `owner`, `member`, `viewer` |
| `SN_ColaboradorRepo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'N'`, `CK` | Tem permissão de push no GitHub (`S`/`N`) |

### `CONFIGURACOES_REFINAMENTO`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_ConfigRefinamento` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Projeto` | `BIGINT` | `UQ`, `FK -> PROJETOS` | Projeto |
| `SN_Ativo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Trava ativa (`S`/`N`) |
| `SN_ExigirDescricao` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Exige descrição detalhada (`S`/`N`) |
| `NR_MinCaracteresDesc` | `INTEGER` | `NOT NULL`, `DEFAULT 20` | Mínimo de caracteres da descrição |
| `SN_ExigirSubtarefa` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Exige ao menos 1 subtarefa (`S`/`N`) |
| `SN_ExigirDataEntrega` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Exige data de entrega (`S`/`N`) |
| `SN_ExigirEstimativa` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Exige estimativa (`S`/`N`) |

### `TIPOS_TAREFA`, `PRIORIDADES_TAREFA` e `ESTIMATIVAS_TAREFA`
Tabelas de catálogo por projeto (`ID_Projeto` FK), contendo:
- `ID_TipoTarefa` / `ID_Prioridade` / `ID_Estimativa` (`BIGINT`, `PK`)
- `ID_Projeto` (`BIGINT`, `FK -> PROJETOS`)
- `CD_Chave` (`VARCHAR(40)`, `NOT NULL`, `UQ` com `ID_Projeto`)
- `NM_Exibicao` (`VARCHAR(80)`, `NOT NULL`)
- `CD_Cor` (`VARCHAR(20)`, `NULL`)
- `CD_PrefixoGit` (`VARCHAR(30)`, `NULL`, em `TIPOS_TAREFA`)
- `NR_Ordem` (`INTEGER`, `NOT NULL`)
- `SN_Ativo` (`CHAR(1)`, `NOT NULL`, `DEFAULT 'S'`, `CK`)

---

## 4. Quadro, Ciclos, Tarefas, Subtarefas e Colaboração

### `COLUNAS_QUADRO`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Coluna` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Projeto` | `BIGINT` | `FK -> PROJETOS` | Projeto |
| `NM_Coluna` | `VARCHAR(80)` | `NOT NULL` | Título da coluna |
| `CD_Cor` | `VARCHAR(20)` | `NOT NULL` | Cor do indicador |
| `NR_Ordem` | `INTEGER` | `NOT NULL` | Posição no quadro |
| `NR_LimiteWip` | `INTEGER` | `NULL` | Limite WIP opcional |

### `CICLOS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Ciclo` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Projeto` | `BIGINT` | `FK -> PROJETOS` | Projeto |
| `NM_Ciclo` | `VARCHAR(100)` | `NOT NULL` | Nome (ex.: `Sprint 12`) |
| `DT_Inicio` | `DATE` | `NOT NULL` | Início |
| `DT_Fim` | `DATE` | `NOT NULL` | Fim |
| `CD_Status` | `VARCHAR(20)` | `NOT NULL` | `planned`, `active`, `completed` |

### `TAREFAS`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_Tarefa` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Projeto` | `BIGINT` | `FK -> PROJETOS`, `IX` | Projeto |
| `ID_TarefaPai` | `BIGINT` | `NULL`, `FK -> TAREFAS` | Tarefa pai (subtarefas hierárquicas) |
| `CD_Tarefa` | `VARCHAR(30)` | `NOT NULL`, `UQ(ID_Projeto, CD_Tarefa)` | Código (ex.: `KRM-002`) |
| `NR_Sequencia` | `INTEGER` | `NOT NULL` | Número sequencial |
| `NM_Titulo` | `VARCHAR(240)` | `NOT NULL` | Título do card |
| `DS_Tarefa` | `TEXT` | `NULL` | Descrição detalhada |
| `ID_TipoTarefa` | `BIGINT` | `FK -> TIPOS_TAREFA` | Tipo |
| `ID_Prioridade` | `BIGINT` | `FK -> PRIORIDADES_TAREFA` | Prioridade |
| `ID_Estimativa` | `BIGINT` | `NULL`, `FK -> ESTIMATIVAS_TAREFA` | Tamanho/estimativa |
| `ID_Coluna` | `BIGINT` | `FK -> COLUNAS_QUADRO`, `IX` | Coluna atual |
| `NR_Ordem` | `INTEGER` | `NOT NULL` | Ordem dentro da coluna |
| `ID_Responsavel` | `BIGINT` | `NULL`, `FK -> USUARIOS` | Dev responsável |
| `ID_Reviewer` | `BIGINT` | `NULL`, `FK -> USUARIOS` | Code reviewer |
| `ID_Qa` | `BIGINT` | `NULL`, `FK -> USUARIOS` | QA responsável |
| `ID_Ciclo` | `BIGINT` | `NULL`, `FK -> CICLOS` | Sprint/Ciclo |
| `DT_Entrega` | `DATE` | `NULL` | Data de entrega |
| `NM_Branch` | `VARCHAR(200)` | `NULL` | Branch vinculada |
| `SN_Bloqueado` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'N'`, `CK` | Card bloqueado (`S`/`N`) |
| `CD_CategoriaBloqueio` | `VARCHAR(30)` | `NULL` | `priority`, `dependency` |
| `DS_MotivoBloqueio` | `VARCHAR(400)` | `NULL` | Motivo do bloqueio |
| `ID_CasoTesteOrigem` | `BIGINT` | `NULL`, `FK -> CASOS_TESTE` | Bug aberto a partir de teste |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Criação |
| `DT_Atualizacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Última atualização |

### `CHECKLIST_ITENS`, `COMENTARIOS_TAREFA` e `ATIVIDADES_TAREFA`
- `CHECKLIST_ITENS`: `ID_ChecklistItem` (`PK`), `ID_Tarefa` (`FK`), `NM_Item` (`VARCHAR(300)`), `SN_Concluido` (`CHAR(1)`, `DEFAULT 'N'`, `CK`), `NR_Ordem` (`INTEGER`).
- `COMENTARIOS_TAREFA`: `ID_Comentario` (`PK`), `ID_Tarefa` (`FK`), `ID_Usuario` (`FK`), `DS_Conteudo` (`TEXT`), `DT_Criacao` (`TIMESTAMPTZ`), `DT_EditavelAte` (`TIMESTAMPTZ`), `DT_EditadoEm` (`TIMESTAMPTZ`, `NULL`).
- `ATIVIDADES_TAREFA`: `ID_Atividade` (`PK`), `ID_Tarefa` (`FK`), `ID_UsuarioAtor` (`FK`, `NULL`), `DS_Acao` (`VARCHAR(400)`), `DT_Criacao` (`TIMESTAMPTZ`).

---

## 5. QA & Casos de Teste

### `CASOS_TESTE`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_CasoTeste` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Tarefa` | `BIGINT` | `FK -> TAREFAS`, `IX` | Demanda testada |
| `CD_CasoTeste` | `VARCHAR(30)` | `NOT NULL` | Código (ex.: `CT-004-1`) |
| `NM_Titulo` | `VARCHAR(240)` | `NOT NULL` | Título do cenário |
| `CD_Status` | `VARCHAR(20)` | `NOT NULL` | `pending`, `done`, `failed`, `fixed`, `impeded` |
| `ID_UsuarioCriador` | `BIGINT` | `FK -> USUARIOS` | Autor do caso de teste |
| `DT_Criacao` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Criação |

### `PASSOS_TESTE`, `EXECUCOES_TESTE`, `EXECUCOES_PASSOS_TESTE` e `EVIDENCIAS_TESTE`
- `PASSOS_TESTE`: `ID_PassoTeste` (`PK`), `ID_CasoTeste` (`FK`), `NR_Ordem` (`INTEGER`), `DS_Acao` (`TEXT`), `DS_ResultadoEsperado` (`TEXT`).
- `EXECUCOES_TESTE`: `ID_Execucao` (`PK`), `ID_CasoTeste` (`FK`), `ID_UsuarioExecutor` (`FK`), `CD_Resultado` (`VARCHAR(20)`), `DS_Observacao` (`TEXT`, `NULL`), `DT_Execucao` (`TIMESTAMPTZ`).
- `EXECUCOES_PASSOS_TESTE`: `ID_ExecucaoPasso` (`PK`), `ID_Execucao` (`FK -> EXECUCOES_TESTE`), `ID_PassoTeste` (`FK -> PASSOS_TESTE`), `CD_Resultado` (`VARCHAR(20)` — `pass`, `fail`, `impeded`, `na`), `DS_Observacao` (`TEXT`, `NULL`).
- `EVIDENCIAS_TESTE`: `ID_Evidencia` (`PK`), `ID_Execucao` (`FK`), `NM_Arquivo` (`VARCHAR(200)`), `URL_Arquivo` (`VARCHAR(500)`), `DS_Nota` (`VARCHAR(300)`, `NULL`).

---

## 6. Integração GitHub, PRs, Regras e Webhooks

### `CONFIGURACOES_GITHUB`
| Coluna | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `ID_ConfigGitHub` | `BIGINT` | `PK`, Identity | Identificador |
| `ID_Projeto` | `BIGINT` | `UQ`, `FK -> PROJETOS` | Projeto |
| `SN_Conectado` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'N'`, `CK` | Repositório conectado (`S`/`N`) |
| `NM_Repositorio` | `VARCHAR(200)` | `NULL` | `org/repo` |
| `URL_Webhook` | `VARCHAR(500)` | `NULL` | Endpoint webhook |
| `TX_WebhookSecret` | `TEXT` | `NULL` | Secret HMAC criptografado |
| `SN_WebhookAtivo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'N'`, `CK` | Webhook ativo (`S`/`N`) |
| `SN_MatchBranch` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Vincular por branch (`S`/`N`) |
| `SN_MatchPrTitulo` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Vincular por título PR (`S`/`N`) |
| `SN_MatchCommit` | `CHAR(1)` | `NOT NULL`, `DEFAULT 'S'`, `CK` | Vincular por commit (`S`/`N`) |

### `PULL_REQUESTS` e `PULL_REQUESTS_REPLICADOS`
- `PULL_REQUESTS`: `ID_PullRequest` (`PK`), `ID_Tarefa` (`FK`), `NR_PullRequest` (`INTEGER`), `NM_BranchBase` (`VARCHAR(120)`), `CD_Status` (`VARCHAR(20)` — `open`, `merged`, `closed`), `SN_Draft` (`CHAR(1)`, `DEFAULT 'S'`, `CK`), `SN_AssinadoAutor` (`CHAR(1)`, `DEFAULT 'S'`, `CK`), `NM_Titulo` (`VARCHAR(240)`), `DS_PullRequest` (`TEXT`, `NULL`), `ID_Autor` (`FK -> USUARIOS`), `ID_Reviewer` (`FK -> USUARIOS`), `DT_Criacao` (`TIMESTAMPTZ`).
- `PULL_REQUESTS_REPLICADOS`: `ID_PrReplicado` (`PK`), `ID_PullRequestPai` (`FK -> PULL_REQUESTS`), `NR_PullRequest` (`INTEGER`), `NM_BranchDestino` (`VARCHAR(120)`), `CD_Status` (`VARCHAR(20)`), `SN_Draft` (`CHAR(1)`, `DEFAULT 'S'`, `CK`).

### `REGRAS_AUTOMACAO` e `LOGS_WEBHOOK`
- `REGRAS_AUTOMACAO`: `ID_Regra` (`PK`), `ID_Projeto` (`FK`), `CD_EventoGitHub` (`VARCHAR(40)`), `ID_ColunaDestino` (`FK -> COLUNAS_QUADRO`), `SN_Ativo` (`CHAR(1)`, `DEFAULT 'S'`, `CK`).
- `LOGS_WEBHOOK`: `ID_LogWebhook` (`PK`), `ID_Projeto` (`FK`), `CD_Evento` (`VARCHAR(60)`), `CD_Tarefa` (`VARCHAR(30)`, `NULL`), `DS_Resumo` (`VARCHAR(400)`), `CD_Status` (`VARCHAR(20)` — `success`, `blocked`, `ignored`), `DT_Recebimento` (`TIMESTAMPTZ`).
