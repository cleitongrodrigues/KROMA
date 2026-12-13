import type {
  AdminAuditEntry,
  Assignee,
  AutomationRule,
  ColumnDef,
  Cycle,
  GitHubConfig,
  GitHubRepoItem,
  GitHubTriggerEvent,
  NamingConfig,
  Priority,
  PriorityDef,
  ProjectInfo,
  RefinementConfig,
  SaasPlanDef,
  Task,
  TaskSize,
  TaskSizeDef,
  TaskType,
  TaskTypeDef,
  TenantAccount,
  WebhookLogEntry,
  TestCase,
} from "../types/kanban";

export const PROJECT_GRADIENTS = [
  {
    id: "violet",
    label: "Roxo KROMA",
    value: "linear-gradient(135deg, #8b5cf6 0%, #5b21b6 100%)",
  },
  {
    id: "ocean",
    label: "Azul Oceano",
    value: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
  },
  {
    id: "emerald",
    label: "Verde Esmeralda",
    value: "linear-gradient(135deg, #10b981 0%, #047857 100%)",
  },
  {
    id: "amber",
    label: "Âmbar Solar",
    value: "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
  },
  {
    id: "crimson",
    label: "Rubi",
    value: "linear-gradient(135deg, #f43f5e 0%, #be123c 100%)",
  },
  {
    id: "cyan",
    label: "Ciano Tech",
    value: "linear-gradient(135deg, #06b6d4 0%, #0e7490 100%)",
  },
];

export const PROJECT_LIST: ProjectInfo[] = [
  {
    id: "core-platform-api",
    name: "Core Platform API",
    shortCode: "TS",
    prefix: "TSK",
    category: "Desenvolvimento",
    repo: "kroma-labs/core-platform",
    webhookActive: true,
    accentGradient: PROJECT_GRADIENTS[0].value,
  },
  {
    id: "web-dashboard",
    name: "Web Dashboard",
    shortCode: "WD",
    prefix: "WEB",
    category: "Produto",
    repo: "kroma-labs/web-dashboard",
    webhookActive: true,
    accentGradient: PROJECT_GRADIENTS[1].value,
  },
  {
    id: "mobile-app",
    name: "Mobile App",
    shortCode: "MB",
    prefix: "MOB",
    category: "Produto",
    repo: "kroma-labs/mobile-app",
    webhookActive: true,
    accentGradient: PROJECT_GRADIENTS[2].value,
  },
];

export const ASSIGNEES: Assignee[] = [
  {
    id: "mc",
    name: "Marina Costa",
    initials: "MC",
    role: "Engineering Lead",
    githubUsername: "marinacosta",
    isRepoCollaborator: true,
    isAdmin: true,
    active: true,
    projectIds: ["core-platform-api", "web-dashboard", "mobile-app"],
  },
  {
    id: "cn",
    name: "Camila Nogueira",
    initials: "CN",
    role: "Staff Backend Engineer",
    githubUsername: "camilanogueira",
    isRepoCollaborator: true,
    isAdmin: false,
    active: true,
    projectIds: ["core-platform-api", "web-dashboard"],
  },
  {
    id: "ra",
    name: "Rafael Alves",
    initials: "RA",
    role: "Senior Backend Engineer",
    githubUsername: "rafaelalves",
    isRepoCollaborator: true,
    isAdmin: false,
    active: true,
    projectIds: ["core-platform-api", "mobile-app"],
  },
  {
    id: "dm",
    name: "Daniel Mendes",
    initials: "DM",
    role: "Platform Engineer",
    githubUsername: "danielmendes",
    isRepoCollaborator: false,
    isAdmin: false,
    active: true,
    projectIds: ["core-platform-api", "web-dashboard"],
  },
];

export const INITIAL_ADMIN_AUDIT_LOGS: AdminAuditEntry[] = [
  {
    id: "aud-1",
    timestamp: "Hoje · 14:15",
    actorName: "Marina Costa",
    action: "Conectou repositório GitHub App",
    target: "kroma-labs/core-platform",
    category: "integration",
  },
  {
    id: "aud-2",
    timestamp: "Hoje · 11:30",
    actorName: "Marina Costa",
    action: "Atualizou permissões de acesso",
    target: "Camila Nogueira (2 projetos)",
    category: "user",
  },
  {
    id: "aud-3",
    timestamp: "Ontem · 17:45",
    actorName: "Marina Costa",
    action: "Criou novo projeto",
    target: "Mobile App (MOB)",
    category: "project",
  },
];

export const COLUMN_COLORS = [
  { label: "Cinza", value: "#717586" },
  { label: "Azul", value: "#3b82f6" },
  { label: "Roxo", value: "#8b5cf6" },
  { label: "Âmbar", value: "#f59e0b" },
  { label: "Verde", value: "#22c55e" },
  { label: "Vermelho", value: "#ef4444" },
  { label: "Ciano", value: "#06b6d4" },
];

export const COLUMNS: ColumnDef[] = [
  { id: "backlog", title: "Backlog", dotColor: "#717586" },
  { id: "todo", title: "A Fazer", dotColor: "#717586" },
  { id: "in_progress", title: "Em Desenvolvimento", dotColor: "#717586" },
  { id: "code_review", title: "Code Review", dotColor: "#f59e0b" },
  { id: "qa", title: "Em Teste", dotColor: "#38bdf8" },
  { id: "done", title: "Concluído", dotColor: "#22c55e" },
];

export const INITIAL_TASK_TYPES: TaskTypeDef[] = [
  { id: "feature", label: "Feature", color: "#8b5cf6", gitPrefix: "feat" },
  { id: "bug", label: "Bug", color: "#ef4444", gitPrefix: "fix" },
  { id: "improvement", label: "Melhoria", color: "#38bdf8", gitPrefix: "chore" },
  { id: "refactor", label: "Refactor", color: "#34d399", gitPrefix: "refactor" },
];

export const INITIAL_PRIORITIES: PriorityDef[] = [
  { id: "urgent", label: "Crítica", color: "#ef4444", level: 4 },
  { id: "high", label: "Alta", color: "#f59e0b", level: 3 },
  { id: "medium", label: "Média", color: "#3b82f6", level: 2 },
  { id: "low", label: "Baixa", color: "#717586", level: 1 },
];

export const INITIAL_TASK_SIZES: TaskSizeDef[] = [
  { id: "P", label: "Tamanho P" },
  { id: "M", label: "Tamanho M" },
  { id: "G", label: "Tamanho G" },
  { id: "GG", label: "Tamanho GG" },
];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  feature: "Feature",
  bug: "Bug",
  improvement: "Melhoria",
  refactor: "Refactor",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: "Crítica",
  high: "Alta",
  medium: "Média",
  low: "Baixa",
};

export const TASK_SIZES: TaskSize[] = ["P", "M", "G", "GG"];

export const INITIAL_CYCLES: Cycle[] = [
  {
    id: "sprint-12",
    name: "Sprint 12",
    startDate: "2026-12-07",
    endDate: "2026-12-18",
    status: "active",
  },
  {
    id: "sprint-13",
    name: "Sprint 13",
    startDate: "2026-12-21",
    endDate: "2027-01-01",
    status: "upcoming",
  },
];

/* ---------- Exemplo de casos de teste (TSK-104) ---------- */

const ev = (name: string, size: number) => ({ name, size, type: "image/png" });

export const SEED_TEST_CASES_TSK104: TestCase[] = [
  {
    id: "tc-104-1",
    code: "CT-104-1",
    title: "Login com token válido",
    expected: "Usuário entra e recebe um token de 15 min",
    steps: [
      { id: "s1", action: "Fazer login com usuário e senha corretos", expected: "Token JWT emitido" },
      { id: "s2", action: "Chamar GET /me com o token", expected: "API retorna 200 com os dados do usuário" },
    ],
    executions: [
      {
        id: "ex-104-1-1",
        number: 1,
        executedAt: "12/12 · 16:10",
        executedById: "ra",
        environment: "Homologação",
        version: "feat/tsk-104-autenticacao-jwt",
        outcome: "pass",
        results: [
          { stepId: "s1", result: "pass", evidence: ev("login_ok.png", 148000) },
          { stepId: "s2", result: "pass", evidence: ev("me_200.png", 121000) },
        ],
      },
    ],
    createdAt: "2026-12-09T10:00:00.000Z",
  },
  {
    id: "tc-104-2",
    code: "CT-104-2",
    title: "Token expirado retorna 401",
    expected: "API retorna 401 Unauthorized",
    precondition: "Token emitido há mais de 15 min",
    steps: [
      { id: "s1", action: "Fazer login e guardar o token emitido", expected: "Token JWT válido por 15 min" },
      { id: "s2", action: "Aguardar 15 min e chamar GET /me com o token", expected: "API retorna 401 Unauthorized" },
    ],
    executions: [
      {
        id: "ex-104-2-1",
        number: 1,
        executedAt: "13/12 · 09:40",
        executedById: "ra",
        environment: "Homologação",
        version: "feat/tsk-104-autenticacao-jwt",
        outcome: "fail",
        bugTaskId: "tsk-109",
        results: [
          { stepId: "s1", result: "pass", evidence: ev("login_ok.png", 148000) },
          {
            stepId: "s2",
            result: "fail",
            obtained: "API retornou 200 e devolveu os dados do usuário com o token expirado.",
            evidence: ev("resposta_200.png", 151000),
          },
        ],
      },
    ],
    createdAt: "2026-12-09T10:05:00.000Z",
  },
  {
    id: "tc-104-3",
    code: "CT-104-3",
    title: "Token de chave antiga vale por 1 h",
    expected: "Token assinado com a chave anterior é aceito até 1 h após a rotação",
    steps: [],
    executions: [
      {
        id: "ex-104-3-1",
        number: 1,
        executedAt: "12/12 · 16:32",
        executedById: "ra",
        environment: "Homologação",
        version: "feat/tsk-104-autenticacao-jwt",
        outcome: "pass",
        results: [{ stepId: "main", result: "pass", evidence: ev("token_antigo_200.png", 133000) }],
      },
    ],
    createdAt: "2026-12-09T10:10:00.000Z",
  },
  {
    id: "tc-104-4",
    code: "CT-104-4",
    title: "Rotação automática a cada 24 h",
    expected: "Nova chave publicada no JWKS e a anterior mantida na janela de transição",
    steps: [],
    executions: [
      {
        id: "ex-104-4-1",
        number: 1,
        executedAt: "12/12 · 17:05",
        executedById: "ra",
        environment: "Homologação",
        version: "feat/tsk-104-autenticacao-jwt",
        outcome: "fail",
        bugTaskId: "tsk-110",
        results: [
          {
            stepId: "main",
            result: "fail",
            obtained: "A chave anterior sumiu do JWKS logo após a rotação.",
            evidence: ev("jwks_sem_chave_antiga.png", 97000),
          },
        ],
      },
    ],
    createdAt: "2026-12-09T10:15:00.000Z",
  },
  {
    id: "tc-104-5",
    code: "CT-104-5",
    title: "Refresh token renova a sessão",
    expected: "Novo token emitido e o refresh token antigo invalidado",
    steps: [],
    executions: [],
    createdAt: "2026-12-09T10:20:00.000Z",
  },
];

/** Bugs abertos a partir das falhas dos casos de teste do TSK-104. */
export const SEED_TEST_BUGS: Task[] = [
  {
    id: "tsk-109",
    code: "TSK-109",
    title: "Falha: Token expirado retorna 401",
    description: [
      "Encontrado em TSK-104 · CT-104-2 — Token expirado retorna 401",
      "",
      "Passos para reproduzir:",
      "1. Fazer login e guardar o token emitido",
      "2. Aguardar 15 min e chamar GET /me com o token",
      "",
      "Esperado: API retorna 401 Unauthorized",
      "Obtido: API retornou 200 e devolveu os dados do usuário com o token expirado.",
      "Ambiente: Homologação · Versão: feat/tsk-104-autenticacao-jwt",
      "Evidência: login_ok.png, resposta_200.png",
    ].join("\n"),
    type: "bug",
    priority: "high",
    columnId: "todo",
    assigneeId: "mc",
    reviewerId: "cn",
    qaId: "ra",
    cycleId: "sprint-12",
    dueDate: "16 de dez",
    checklist: [],
    foundIn: { taskId: "tsk-104", taskCode: "TSK-104", caseCode: "CT-104-2" },
    activities: [
      {
        id: "act-bug-109",
        actorId: "ra",
        action: "abriu este bug a partir da falha em CT-104-2 (TSK-104)",
        createdAt: "13 de dez · 09:40",
      },
    ],
  },
  {
    id: "tsk-110",
    code: "TSK-110",
    title: "Falha: Rotação automática a cada 24 h",
    description: [
      "Encontrado em TSK-104 · CT-104-4 — Rotação automática a cada 24 h",
      "",
      "Esperado: Nova chave publicada no JWKS e a anterior mantida na janela de transição",
      "Obtido: A chave anterior sumiu do JWKS logo após a rotação.",
      "Ambiente: Homologação · Versão: feat/tsk-104-autenticacao-jwt",
      "Evidência: jwks_sem_chave_antiga.png",
    ].join("\n"),
    type: "bug",
    priority: "high",
    columnId: "done",
    assigneeId: "mc",
    reviewerId: "cn",
    qaId: "ra",
    cycleId: "sprint-12",
    dueDate: "13 de dez",
    checklist: [],
    foundIn: { taskId: "tsk-104", taskCode: "TSK-104", caseCode: "CT-104-4" },
    activities: [
      {
        id: "act-bug-110",
        actorId: "ra",
        action: "abriu este bug a partir da falha em CT-104-4 (TSK-104)",
        createdAt: "12 de dez · 17:05",
      },
    ],
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: "tsk-101",
    code: "TSK-101",
    title: "Adicionar autenticação SSO para contas enterprise",
    description:
      "Configurar suporte a SAML 2.0 e OIDC para organizações enterprise, permitindo provisionamento automático de usuários e vinculação por domínio corporativo.",
    type: "feature",
    priority: "medium",
    columnId: "backlog",
    assigneeId: "cn",
    reviewerId: "ra",
    qaId: "dm",
    cycleId: "sprint-13",
    dueDate: "22 de dez",
    checklist: [
      { id: "c1", label: "Definir contrato SAML/OIDC com provedores", done: false },
      { id: "c2", label: "Criar endpoints de callback e metadados", done: false },
      { id: "c3", label: "Adicionar testes de integração de login SSO", done: false },
    ],
  },
  {
    id: "tsk-102",
    code: "TSK-102",
    title: "Corrigir duplicidade de eventos no webhook de cobrança",
    description:
      "Eventos reenviados pelo gateway de pagamento estão disparando processamento duplicado de faturas. Implementar chave de idempotência persistida em banco.",
    type: "bug",
    priority: "urgent",
    size: "M",
    columnId: "backlog",
    assigneeId: "ra",
    reviewerId: "dm",
    qaId: "mc",
    cycleId: "sprint-12",
    dueDate: "18 de dez",
    checklist: [
      { id: "c1", label: "Reproduzir cenário de retry simultâneo", done: true },
      { id: "c2", label: "Adicionar índice único para event_id", done: false },
      { id: "c3", label: "Validar alertas de monitoramento", done: false },
    ],
  },
  {
    id: "tsk-103",
    code: "TSK-103",
    title: "Migrar fila de eventos para processamento assíncrono",
    description:
      "Mover o disparo de notificações e auditoria do fluxo síncrono das requisições HTTP para workers assíncronos com política de retry exponencial.",
    type: "improvement",
    priority: "high",
    size: "M",
    columnId: "todo",
    assigneeId: "dm",
    reviewerId: "mc",
    qaId: "cn",
    cycleId: "sprint-12",
    dueDate: "18 de dez",
    checklist: [
      { id: "c1", label: "Provisionar filas e dead-letter queue", done: true },
      { id: "c2", label: "Atualizar produtores na API principal", done: false },
      { id: "c3", label: "Configurar métricas de backlog da fila", done: false },
    ],
  },
  {
    id: "tsk-104",
    code: "TSK-104",
    title: "Implementar autenticação JWT com rotação de chaves",
    description:
      "Adotar rotação periódica de chaves JWKS com janela de transição para evitar invalidação abrupta de sessões ativas.",
    type: "feature",
    priority: "high",
    size: "G",
    columnId: "qa",
    assigneeId: "mc",
    reviewerId: "cn",
    qaId: "ra",
    cycleId: "sprint-12",
    dueDate: "15 de dez",
    branch: "feat/tsk-104-autenticacao-jwt",
    testCases: SEED_TEST_CASES_TSK104,
    blocked: {
      reasonType: "dependency",
      blockingTaskId: "tsk-109",
      note: "Aguardando correção de TSK-109",
      blockedAt: "13 de dez · 09:40",
    },
    checklist: [
      { id: "c1", label: "Publicar endpoint /.well-known/jwks.json", done: true },
      { id: "c2", label: "Implementar rotação automática de kid", done: true },
      { id: "c3", label: "Suportar validação com chave anterior", done: false },
      { id: "c4", label: "Atualizar documentação de segurança", done: false },
    ],
    comments: [
      {
        id: "cm-1",
        authorId: "mc",
        content:
          "Janela de transição definida em 24h para manter tokens antigos válidos durante a rotação do JWKS.",
        createdAt: "10 de dez · 14:20",
      },
    ],
    activities: [
      {
        id: "act-1",
        actorId: "mc",
        action: "criou a branch feat/tsk-104-autenticacao-jwt",
        createdAt: "10 de dez · 11:05",
      },
      {
        id: "act-2",
        actorId: "mc",
        action: "moveu de A Fazer para Em Desenvolvimento",
        createdAt: "10 de dez · 11:05",
      },
    ],
  },
  {
    id: "tsk-105",
    code: "TSK-105",
    title: "Resolver falha intermitente no webhook do GitHub",
    description:
      "Investigar timeouts ocasionais na verificação da assinatura HMAC-SHA256 quando payloads de push excedem 2MB.",
    type: "bug",
    priority: "urgent",
    columnId: "in_progress",
    assigneeId: "ra",
    reviewerId: "dm",
    qaId: "mc",
    cycleId: "sprint-12",
    dueDate: "14 de dez",
    branch: "fix/tsk-105-erro-webhook-github",
    checklist: [
      { id: "c1", label: "Capturar payloads que geram falha", done: true },
      { id: "c2", label: "Ajustar leitura do raw body stream", done: false },
      { id: "c3", label: "Cobrir caso de payload grande em testes", done: false },
    ],
  },
  {
    id: "tsk-106",
    code: "TSK-106",
    title: "Expor métricas de latência por endpoint",
    description:
      "Instrumentar histogramas P50, P95 e P99 por rota HTTP no formato Prometheus para dashboards de SLO.",
    type: "feature",
    priority: "medium",
    columnId: "code_review",
    assigneeId: "dm",
    reviewerId: "mc",
    qaId: "cn",
    cycleId: "sprint-12",
    dueDate: "12 de dez",
    branch: "feat/tsk-106-metricas-latencia",
    pr: {
      number: 42,
      status: "open",
      title: "feat: expose per-endpoint latency histograms",
      reviewerId: "mc",
      authorId: "dm",
      signedByAuthor: true,
    },
    checklist: [
      { id: "c1", label: "Criar middleware de coleta de duração", done: true },
      { id: "c2", label: "Normalizar labels de rotas parametrizadas", done: true },
      { id: "c3", label: "Exportar rota /metrics protegida", done: true },
      { id: "c4", label: "Aprovação do time de SRE", done: false },
    ],
    comments: [
      {
        id: "cm-2",
        authorId: "dm",
        content:
          "PR #42 aberto com histogramas P50/P95/P99. Falta apenas validar o scrape no ambiente de staging.",
        createdAt: "10 de dez · 16:40",
      },
    ],
    activities: [
      {
        id: "act-3",
        actorId: "dm",
        action: "abriu o PR #42 para revisão",
        createdAt: "10 de dez · 16:35",
      },
    ],
  },
  {
    id: "tsk-107",
    code: "TSK-107",
    title: "Reduzir acoplamento do serviço de notificações",
    description:
      "Extrair adaptadores de e-mail, Slack e webhook para interfaces independentes, simplificando testes unitários e adição de novos canais.",
    type: "refactor",
    priority: "low",
    columnId: "code_review",
    assigneeId: "mc",
    reviewerId: "cn",
    qaId: "ra",
    cycleId: "sprint-12",
    dueDate: "19 de dez",
    branch: "refactor/tsk-107-service-notificacoes",
    pr: {
      number: 43,
      status: "open",
      title: "refactor: decouple notification delivery adapters",
      authorId: "mc",
      reviewerId: "cn",
      signedByAuthor: true,
    },
    checklist: [
      { id: "c1", label: "Definir interface NotificationChannel", done: true },
      { id: "c2", label: "Migrar providers de e-mail e webhook", done: true },
      { id: "c3", label: "Garantir 100% dos testes passando", done: true },
    ],
  },
  {
    id: "tsk-108",
    code: "TSK-108",
    title: "Normalizar respostas de erro da API pública",
    description:
      "Padronizar todos os erros 4xx e 5xx seguindo o formato RFC 7807 (Problem Details) com código de rastreio `request_id`.",
    type: "bug",
    priority: "high",
    columnId: "done",
    assigneeId: "ra",
    reviewerId: "dm",
    qaId: "mc",
    cycleId: "sprint-12",
    dueDate: "09 de dez",
    branch: "fix/tsk-108-respostas-erro-api",
    pr: {
      number: 41,
      status: "merged",
      title: "fix: standardize public API error payloads",
    },
    checklist: [
      { id: "c1", label: "Definir schema padrão de erro", done: true },
      { id: "c2", label: "Aplicar interceptor global de exceções", done: true },
      { id: "c3", label: "Atualizar especificação OpenAPI", done: true },
    ],
  },
  ...SEED_TEST_BUGS,
];

export const GITHUB_TRIGGER_META: Record<
  GitHubTriggerEvent,
  {
    label: string;
    webhookEvent: string;
    defaultDescription: string;
    actionLabel: string;
  }
> = {
  branch_created: {
    label: "Branch criada com código TSK-*",
    webhookEvent: "create.branch",
    defaultDescription:
      "Quando uma nova branch contendo o identificador da tarefa é criada no repositório, move o card automaticamente para a etapa escolhida.",
    actionLabel: "Criar branch",
  },
  pr_opened: {
    label: "Pull Request aberto",
    webhookEvent: "pull_request.opened",
    defaultDescription:
      "Ao abrir um PR vinculado à tarefa, atualiza o badge de PR no card e move para a etapa de revisão.",
    actionLabel: "Abrir PR",
  },
  pr_changes_requested: {
    label: "Alterações solicitadas no Review",
    webhookEvent: "pull_request_review.changes_requested",
    defaultDescription:
      "Quando um revisor solicita ajustes no Pull Request, retorna a demanda automaticamente para desenvolvimento.",
    actionLabel: "Solicitar alterações no PR",
  },
  pr_approved: {
    label: "Pull Request aprovado no Review",
    webhookEvent: "pull_request_review.approved",
    defaultDescription:
      "Quando o PR recebe aprovação dos revisores e checks passam, move o card para a coluna configurada.",
    actionLabel: "Aprovar PR",
  },
  pr_merged: {
    label: "Pull Request mergeado na main",
    webhookEvent: "pull_request.merged",
    defaultDescription:
      "Quando o Pull Request é mergeado com sucesso, marca o status como Mergeado e conclui a tarefa automaticamente.",
    actionLabel: "Mergear PR",
  },
  pr_closed: {
    label: "Pull Request fechado sem merge",
    webhookEvent: "pull_request.closed",
    defaultDescription:
      "Se um PR for fechado sem merge, devolve o card para a coluna configurada evitando itens órfãos em revisão.",
    actionLabel: "Fechar PR sem merge",
  },
};

export const AVAILABLE_GITHUB_REPOS: GitHubRepoItem[] = [
  {
    id: 1049201,
    fullName: "kroma-labs/core-platform",
    visibility: "private",
    defaultBranch: "main",
  },
  {
    id: 1049202,
    fullName: "kroma-labs/web-dashboard",
    visibility: "private",
    defaultBranch: "main",
  },
  {
    id: 1049203,
    fullName: "kroma-labs/mobile-app",
    visibility: "private",
    defaultBranch: "main",
  },
  {
    id: 1049204,
    fullName: "kroma-labs/design-system",
    visibility: "public",
    defaultBranch: "main",
  },
];

export const INITIAL_NAMING_CONFIG: NamingConfig = {
  prefix: "TSK",
  numberPadding: 3,
  startNumber: 1,
  branchIncludeType: true,
  branchIncludeSlug: true,
  branchCase: "lower",
  branchSeparator: "-",
};

export const INITIAL_REFINEMENT_CONFIG: RefinementConfig = {
  enabled: true,
  requireDescription: true,
  requireChecklist: true,
  requireDueDate: true,
  requireSize: true,
};

export const INITIAL_GITHUB_CONFIG: GitHubConfig = {
  connected: true,
  repoId: 1049201,
  repo: "kroma-labs/core-platform",
  webhookActive: true,
  webhookUrl: "https://api.kroma.dev/v1/webhooks/github/core-platform-api",
  webhookSecret: "whsec_kroma_9f8e7d6c5b4a3210a9f4",
  matchBranch: true,
  matchPrTitle: true,
  matchCommit: false,
};

export const INITIAL_AUTOMATIONS: AutomationRule[] = [
  {
    id: "auto-branch",
    triggerType: "branch_created",
    trigger: GITHUB_TRIGGER_META.branch_created.label,
    description: GITHUB_TRIGGER_META.branch_created.defaultDescription,
    targetColumn: "in_progress",
    enabled: true,
  },
  {
    id: "auto-pr-open",
    triggerType: "pr_opened",
    trigger: GITHUB_TRIGGER_META.pr_opened.label,
    description: GITHUB_TRIGGER_META.pr_opened.defaultDescription,
    targetColumn: "code_review",
    enabled: true,
  },
  {
    id: "auto-pr-changes",
    triggerType: "pr_changes_requested",
    trigger: GITHUB_TRIGGER_META.pr_changes_requested.label,
    description: GITHUB_TRIGGER_META.pr_changes_requested.defaultDescription,
    targetColumn: "in_progress",
    enabled: true,
  },
  {
    id: "auto-pr-approved",
    triggerType: "pr_approved",
    trigger: GITHUB_TRIGGER_META.pr_approved.label,
    description:
      "Quando o code review aprova o PR, o card vai para Em Teste para o QA testar antes do merge.",
    targetColumn: "qa",
    enabled: true,
  },
  {
    id: "auto-pr-merge",
    triggerType: "pr_merged",
    trigger: GITHUB_TRIGGER_META.pr_merged.label,
    description: GITHUB_TRIGGER_META.pr_merged.defaultDescription,
    targetColumn: "done",
    enabled: true,
  },
];

export const PROJECT_SEED_TASKS: Record<string, Task[]> = {
  "core-platform-api": INITIAL_TASKS,
  "web-dashboard": [
    {
      id: "web-001",
      code: "WEB-001",
      title: "Criar gráficos de lead time e throughput por sprint",
      description:
        "Exibir métricas de vazão semanal e tempo médio por etapa do fluxo no painel analítico.",
      type: "feature",
      priority: "high",
      size: "G",
      columnId: "in_progress",
      assigneeId: "mc",
      reviewerId: "cn",
      qaId: "ra",
      dueDate: "19 de dez",
      branch: "feat/web-001-graficos-lead-time",
      checklist: [
        { id: "c1", label: "Definir contratos de agregação da API", done: true },
        { id: "c2", label: "Construir componente de gráfico responsivo", done: false },
      ],
    },
    {
      id: "web-002",
      code: "WEB-002",
      title: "Ajustar contraste dos badges no tema claro",
      description:
        "Melhorar acessibilidade AA nos selos de status e PR no modo claro.",
      type: "improvement",
      priority: "medium",
      size: "P",
      columnId: "code_review",
      assigneeId: "cn",
      reviewerId: "ra",
      qaId: "dm",
      dueDate: "16 de dez",
      branch: "chore/web-002-contraste-tema-claro",
      pr: { number: 18, status: "open", title: "chore(WEB-002): melhorar contraste no tema claro" },
      checklist: [
        { id: "c1", label: "Revisar tokens CSS de tema claro", done: true },
        { id: "c2", label: "Validar contraste mínimo 4.5:1", done: true },
      ],
    },
    {
      id: "web-003",
      code: "WEB-003",
      title: "Adicionar filtros salvos por usuário na barra superior",
      description:
        "Permitir salvar combinações de filtro frequentes como visualizações rápidas.",
      type: "feature",
      priority: "medium",
      columnId: "backlog",
      assigneeId: "dm",
      reviewerId: "mc",
      qaId: "cn",
      dueDate: "28 de dez",
      checklist: [
        { id: "c1", label: "Desenhar UX do seletor de filtros salvos", done: false },
      ],
    },
  ],
  "mobile-app": [
    {
      id: "mob-001",
      code: "MOB-001",
      title: "Notificações push quando um PR aguarda revisão",
      description:
        "Integrar Firebase/APNs para alertar o reviewer assim que for marcado em um Pull Request.",
      type: "feature",
      priority: "urgent",
      size: "M",
      columnId: "in_progress",
      assigneeId: "ra",
      reviewerId: "dm",
      qaId: "mc",
      dueDate: "17 de dez",
      branch: "feat/mob-001-push-review",
      checklist: [
        { id: "c1", label: "Registrar token de dispositivo", done: true },
        { id: "c2", label: "Tratar deep link para detalhes da tarefa", done: false },
      ],
    },
    {
      id: "mob-002",
      code: "MOB-002",
      title: "Modo offline de leitura para lista de demandas",
      description:
        "Armazenar cache local das tarefas atribuídas ao usuário para consulta sem conexão.",
      type: "improvement",
      priority: "low",
      size: "G",
      columnId: "todo",
      assigneeId: "mc",
      reviewerId: "cn",
      qaId: "ra",
      dueDate: "29 de dez",
      checklist: [
        { id: "c1", label: "Configurar cache persistente", done: false },
      ],
    },
  ],
};

export const INITIAL_WEBHOOK_LOGS: WebhookLogEntry[] = [
  {
    id: "log-1",
    timestamp: "14:42",
    event: "pull_request.merged",
    taskCode: "TSK-108",
    taskId: "tsk-108",
    summary: "PR #41 mergeado em main por Rafael Alves",
    transition: "Code Review → Concluído",
    status: "success",
  },
  {
    id: "log-2",
    timestamp: "13:18",
    event: "pull_request.opened",
    taskCode: "TSK-107",
    taskId: "tsk-107",
    summary: "PR #43 aberto a partir de refactor/tsk-107-service-notificacoes",
    transition: "Em Desenvolvimento → Code Review",
    status: "success",
  },
  {
    id: "log-3",
    timestamp: "11:05",
    event: "create.branch",
    taskCode: "TSK-104",
    taskId: "tsk-104",
    summary: "Branch feat/tsk-104-autenticacao-jwt detectada",
    transition: "A Fazer → Em Desenvolvimento",
    status: "success",
  },
];

export const INITIAL_SAAS_PLANS: SaasPlanDef[] = [
  {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    maxUsers: 5,
    maxProjects: 2,
    githubAppIncluded: false,
  },
  {
    id: "pro",
    name: "Pro",
    priceMonthly: 149,
    maxUsers: 25,
    maxProjects: 15,
    githubAppIncluded: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    priceMonthly: 499,
    maxUsers: null,
    maxProjects: null,
    githubAppIncluded: true,
  },
];

export const INITIAL_TENANTS: TenantAccount[] = [
  {
    id: "ten-1",
    companyName: "Kroma Labs",
    ownerName: "Marina Costa",
    ownerEmail: "marina@kromalabs.io",
    planId: "enterprise",
    status: "active",
    mrr: 499,
    usersCount: 18,
    projectsCount: 6,
    expiresAt: "2027-01-15",
    createdAt: "2026-06-10",
  },
  {
    id: "ten-2",
    companyName: "Vortex FinTech",
    ownerName: "Henrique Duarte",
    ownerEmail: "henrique@vortexfin.com.br",
    planId: "pro",
    status: "expiring",
    mrr: 149,
    usersCount: 12,
    projectsCount: 4,
    expiresAt: "2026-12-16",
    createdAt: "2026-08-02",
  },
  {
    id: "ten-3",
    companyName: "NuvemLog Sistemas",
    ownerName: "Beatriz Almeida",
    ownerEmail: "bia@nuvemlog.com",
    planId: "pro",
    status: "active",
    mrr: 149,
    usersCount: 9,
    projectsCount: 3,
    expiresAt: "2027-01-08",
    createdAt: "2026-09-14",
  },
  {
    id: "ten-4",
    companyName: "Pulse Health Tech",
    ownerName: "Thiago Nogueira",
    ownerEmail: "thiago@pulsehealth.io",
    planId: "pro",
    status: "trial",
    mrr: 0,
    usersCount: 4,
    projectsCount: 2,
    expiresAt: "2026-12-19",
    createdAt: "2026-12-05",
  },
  {
    id: "ten-5",
    companyName: "Studio Pixel Dev",
    ownerName: "Carla Menezes",
    ownerEmail: "carla@studiopixel.dev",
    planId: "free",
    status: "active",
    mrr: 0,
    usersCount: 3,
    projectsCount: 1,
    expiresAt: "2099-12-31",
    createdAt: "2026-10-20",
  },
  {
    id: "ten-6",
    companyName: "DataBridge Analytics",
    ownerName: "Eduardo Lima",
    ownerEmail: "eduardo@databridge.com.br",
    planId: "enterprise",
    status: "suspended",
    mrr: 0,
    usersCount: 22,
    projectsCount: 8,
    expiresAt: "2026-12-01",
    createdAt: "2026-05-12",
  },
];
