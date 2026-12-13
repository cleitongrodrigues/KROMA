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

export const PROJECT_LIST: ProjectInfo[] = [];

export const ASSIGNEES: Assignee[] = [
  {
    id: "cleiton",
    name: "Cleiton",
    initials: "CL",
    role: "Master / Tech Lead",
    githubUsername: "cleiton",
    isRepoCollaborator: true,
    isAdmin: true,
    active: true,
    projectIds: [],
  },
  {
    id: "luana",
    name: "Luana",
    initials: "LU",
    role: "Admin / Product & QA",
    githubUsername: "luana",
    isRepoCollaborator: true,
    isAdmin: true,
    active: true,
    projectIds: [],
  },
];

export const INITIAL_ADMIN_AUDIT_LOGS: AdminAuditEntry[] = [];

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

export const INITIAL_CYCLES: Cycle[] = [];

export const SEED_TEST_CASES_TSK104: TestCase[] = [];

export const SEED_TEST_BUGS: Task[] = [];

export const INITIAL_TASKS: Task[] = [];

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
  prefix: "KRM",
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

export const PROJECT_SEED_TASKS: Record<string, Task[]> = {};

export const INITIAL_WEBHOOK_LOGS: WebhookLogEntry[] = [];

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

export const INITIAL_TENANTS: TenantAccount[] = [];
