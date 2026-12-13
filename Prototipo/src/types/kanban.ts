export type ColumnId = string;

export type TaskType = string;

export type Priority = string;

export type TaskSize = string;

export interface TaskTypeDef {
  id: string;
  label: string;
  color: string;
  gitPrefix: string;
}

export interface PriorityDef {
  id: string;
  label: string;
  color: string;
  level: number;
}

export interface TaskSizeDef {
  id: string;
  label: string;
}

export type PrStatus = "open" | "merged";

export type NavView =
  | "kanban"
  | "list"
  | "backlog"
  | "metrics"
  | "automations"
  | "settings"
  | "admin";

export interface Assignee {
  id: string;
  name: string;
  initials: string;
  role: string;
  githubUsername?: string;
  avatarUrl?: string;
  isRepoCollaborator: boolean;
  isAdmin?: boolean;
  active?: boolean;
  projectIds?: string[];
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  action: string;
  target: string;
  category: "project" | "user" | "integration" | "system";
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ReplicatedPullRequestInfo {
  number: number;
  targetBranch: string;
  status: PrStatus;
  isDraft?: boolean;
}

export interface PullRequestInfo {
  number: number;
  status: PrStatus;
  isDraft?: boolean;
  baseBranch?: string;
  title?: string;
  description?: string;
  reviewerId?: string;
  authorId?: string;
  signedByAuthor?: boolean;
  replicatedPrs?: ReplicatedPullRequestInfo[];
}

export interface TaskComment {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
  createdAtMs?: number;
  editedAt?: string;
}

export interface TaskBlockInfo {
  reasonType: "dependency" | "priority";
  blockingTaskId?: string;
  note?: string;
  blockedAt: string;
}

export interface TaskActivity {
  id: string;
  actorId: string;
  action: string;
  createdAt: string;
}

export interface Cycle {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "active" | "upcoming" | "completed";
}

export interface Task {
  id: string;
  code: string;
  title: string;
  description: string;
  type: TaskType;
  priority: Priority;
  size?: TaskSize;
  columnId: ColumnId;
  /** Dev: responsável pelo desenvolvimento. */
  assigneeId: string;
  /** Code review: quem revisa o PR. Vem antes do QA no fluxo. */
  reviewerId?: string;
  /** QA: quem testa a demanda depois do code review. */
  qaId?: string;
  cycleId?: string;
  parentId?: string;
  dueDate: string;
  branch?: string;
  pr?: PullRequestInfo;
  blocked?: TaskBlockInfo;
  checklist: ChecklistItem[];
  comments?: TaskComment[];
  activities?: TaskActivity[];
  /** Casos de teste escritos pelo QA (executados na raia de teste). */
  testCases?: TestCase[];
  /** Preenchido quando a demanda é um bug criado a partir de uma falha de teste. */
  foundIn?: BugOrigin;
}

export interface ColumnDef {
  id: ColumnId;
  title: string;
  dotColor: string;
  wipLimit?: number;
}

export type GitHubTriggerEvent =
  | "branch_created"
  | "pr_opened"
  | "pr_changes_requested"
  | "pr_approved"
  | "pr_merged"
  | "pr_closed";

export interface AutomationRule {
  id: string;
  triggerType: GitHubTriggerEvent;
  trigger: string;
  description: string;
  targetColumn: ColumnId;
  enabled: boolean;
  custom?: boolean;
}

export interface WebhookLogEntry {
  id: string;
  timestamp: string;
  event: string;
  taskCode: string;
  taskId?: string;
  summary: string;
  transition?: string;
  status: "success" | "blocked" | "ignored";
}

export interface GitHubRepoItem {
  id: number;
  fullName: string;
  visibility: "private" | "public";
  defaultBranch: string;
}

export interface GitHubConfig {
  connected: boolean;
  repoId?: number;
  repo: string;
  webhookActive: boolean;
  webhookUrl: string;
  webhookSecret: string;
  matchBranch: boolean;
  matchPrTitle: boolean;
  matchCommit: boolean;
}

export interface NamingConfig {
  prefix: string;
  numberPadding: number;
  startNumber: number;
  branchIncludeType: boolean;
  branchIncludeSlug: boolean;
  branchCase: "lower" | "upper";
  branchSeparator: "-" | "_";
}

export interface RefinementConfig {
  enabled: boolean;
  requireDescription: boolean;
  requireChecklist: boolean;
  requireDueDate: boolean;
  requireSize: boolean;
}

export interface ProjectInfo {
  id: string;
  name: string;
  shortCode: string;
  prefix: string;
  category: string;
  repo: string;
  webhookActive: boolean;
  accentGradient?: string;
}

export type SaasPlanId = "free" | "pro" | "enterprise";

export type TenantStatus = "active" | "trial" | "expiring" | "suspended";

export interface TenantAccount {
  id: string;
  companyName: string;
  ownerName: string;
  ownerEmail: string;
  planId: SaasPlanId;
  status: TenantStatus;
  mrr: number;
  usersCount: number;
  projectsCount: number;
  expiresAt: string; // YYYY-MM-DD
  createdAt: string;
}

export interface SaasPlanDef {
  id: SaasPlanId;
  name: string;
  priceMonthly: number;
  maxUsers: number | null; // null = ilimitado
  maxProjects: number | null;
  githubAppIncluded: boolean;
}

/* ---------- Casos de teste (QA) ---------- */

/** Resultado de um passo na execução. "impeded" = Impedido (ex.: ambiente fora do ar). */
export type TestStepResult = "pass" | "fail" | "impeded" | "na";

/** Status do caso de teste, derivado das execuções. */
export type TestCaseStatus = "pending" | "done" | "failed" | "fixed" | "impeded";

export interface TestEvidence {
  name: string;
  size: number;
  type: string;
  /** Prévia (só imagens pequenas) para não estourar o armazenamento do navegador. */
  dataUrl?: string;
}

export interface TestStep {
  id: string;
  action: string;
  expected: string;
}

export interface TestStepRun {
  stepId: string;
  result: TestStepResult;
  obtained?: string;
  evidence?: TestEvidence;
  reason?: string;
}

/** Cada execução fica guardada: reexecutar nunca apaga a anterior. */
export interface TestExecution {
  id: string;
  number: number;
  executedAt: string;
  executedById: string;
  environment: string;
  version?: string;
  results: TestStepRun[];
  outcome: "pass" | "fail" | "impeded";
  bugTaskId?: string;
}

export interface TestCase {
  id: string;
  code: string;
  title: string;
  expected: string;
  precondition?: string;
  steps: TestStep[];
  executions: TestExecution[];
  createdAt: string;
}

/** Origem de um bug aberto a partir de uma falha de teste. */
export interface BugOrigin {
  taskId: string;
  taskCode: string;
  caseCode: string;
}
