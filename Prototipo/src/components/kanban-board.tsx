import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type {
  AdminAuditEntry,
  Assignee,
  AutomationRule,
  ColumnDef,
  ColumnId,
  Cycle,
  GitHubConfig,
  NamingConfig,
  NavView,
  Priority,
  PriorityDef,
  ProjectInfo,
  RefinementConfig,
  SaasPlanDef,
  Task,
  TaskActivity,
  TaskSizeDef,
  TaskType,
  TaskTypeDef,
  TenantAccount,
  WebhookLogEntry,
} from "../types/kanban";
import {
  ASSIGNEES,
  COLUMNS,
  COLUMN_COLORS,
  INITIAL_ADMIN_AUDIT_LOGS,
  INITIAL_AUTOMATIONS,
  INITIAL_CYCLES,
  INITIAL_GITHUB_CONFIG,
  INITIAL_NAMING_CONFIG,
  INITIAL_PRIORITIES,
  INITIAL_REFINEMENT_CONFIG,
  INITIAL_SAAS_PLANS,
  INITIAL_TASK_SIZES,
  INITIAL_TASK_TYPES,
  INITIAL_TENANTS,
  INITIAL_WEBHOOK_LOGS,
  PROJECT_LIST,
  PROJECT_SEED_TASKS,
  SEED_TEST_BUGS,
  SEED_TEST_CASES_TSK104,
} from "../data/initial-data";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BacklogIcon,
  BarChartIcon,
  BellIcon,
  BrandLogoIcon,
  ChevronDownIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  CloseIcon,
  EditIcon,
  FilterBarsIcon,
  GitBranchIcon,
  GithubIcon,
  GripVerticalIcon,
  KanbanIcon,
  ListIcon,
  LogOutIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PlusIcon,
  RepeatIcon,
  RowsCompactIcon,
  SearchIcon,
  SignalIcon,
  SlidersIcon,
  SunIcon,
  TrashIcon,
  UploadIcon,
  UserCircleIcon,
} from "./icons";
import { TaskCard } from "./task-card";
import { TaskDetailModal } from "./task-detail-modal";
import { NewTaskModal } from "./new-task-modal";
import {
  ImportMdModal,
  type ImportMarkdownPayload,
} from "./import-md-modal";
import { DeleteColumnModal } from "./delete-column-modal";
import {
  ConfirmDeleteModal,
  type PendingDeleteAction,
} from "./confirm-delete-modal";
import { UserProfilePage } from "./user-profile-page";
import { UserAvatar } from "./user-avatar";
import { ListView, type BulkTaskPatch } from "./list-view";
import { BacklogView } from "./backlog-view";
import { AutomationsView } from "./automations-view";
import { SettingsView } from "./settings-view";
import { MetricsView } from "./metrics-view";
import { ProjectSelectorScreen } from "./project-selector";
import { AdminPanel } from "./admin-panel";
import { SaasBackoffice } from "./saas-backoffice";
import { LoginScreen } from "./login-screen";
import { checkRefinementGate } from "../utils/readiness";
import {
  TEST_COLUMN_ID,
  checkTestGate,
  summarizeTests,
} from "../utils/testing";
import type { BugDraft } from "./test-cases-section";
import {
  formatTaskCode,
  getNextTaskCode,
  renumberTasksWithConfig,
  sanitizePrefix,
} from "../utils/naming";
import {
  isSupabaseConfigured,
  loadCloudWorkspaceState,
  saveCloudWorkspaceState,
} from "../utils/supabase-sync";

const STORAGE_KEY = "kroma-tasks-v2";
const PROJECT_TASKS_KEY = "kroma-project-tasks-v2";
const COLUMNS_KEY = "kroma-columns-v2";
const PROJECTS_KEY = "kroma-projects-v3";
const ASSIGNEES_KEY = "kroma-assignees-v3";
const CURRENT_USER_KEY = "kroma-current-user-v3";
const AUTH_KEY = "kroma-auth-v3";
const REFINEMENT_KEY = "kroma-refinement-v2";
const CYCLES_KEY = "kroma-cycles-v2";
const CYCLES_ENABLED_KEY = "kroma-cycles-enabled-v2";
const TASK_TYPES_KEY = "kroma-task-types-v2";
const PRIORITIES_KEY = "kroma-priorities-v2";
const TASK_SIZES_KEY = "kroma-task-sizes-v2";
const AUTOMATIONS_KEY = "kroma-automations-v2";
const GITHUB_CONFIG_KEY = "kroma-github-v2";
const NAMING_CONFIG_KEY = "kroma-naming-v2";
const WEBHOOK_LOGS_KEY = "kroma-webhook-logs-v2";
const ADMIN_AUDIT_KEY = "kroma-admin-audit-v2";
const THEME_KEY = "kroma-theme-v2";
const DENSITY_KEY = "kroma-density-v2";

const SEED_TESTS_FLAG = "kroma-seed-tests-v2";

/**
 * Migração (roda uma vez): quadros salvos antes dos casos de teste recebem os
 * exemplos do TSK-104 e os bugs gerados pelas falhas. Mantém os casos que a
 * pessoa já criou e não sobrescreve nenhuma demanda existente.
 */
function withSeedTestCases(
  map: Record<string, Task[]>,
): Record<string, Task[]> {
  const projectId = "core-platform-api";
  const list = map[projectId];
  if (!list || list === PROJECT_SEED_TASKS[projectId]) return map;
  try {
    if (window.localStorage.getItem(SEED_TESTS_FLAG)) return map;
  } catch {
    // segue sem a marca
  }
  const target = list.find((t) => t.id === "tsk-104" || t.code === "TSK-104");
  if (!target) return map;
  const existingCases = target.testCases ?? [];
  if (existingCases.some((tc) => tc.id.startsWith("tc-104-"))) return map;

  // Bugs de exemplo: pula se o id já existe; se o código estiver em uso, usa o próximo livre.
  const usedCodes = new Set(list.map((t) => t.code));
  const usedNumbers = list
    .map((t) => Number.parseInt(t.code.split("-").pop() ?? "", 10))
    .filter((n) => !Number.isNaN(n));
  let nextNumber = Math.max(0, ...usedNumbers) + 1;
  const bugs = SEED_TEST_BUGS.filter((bug) => !list.some((t) => t.id === bug.id)).map(
    (bug) => {
      let code = bug.code;
      if (usedCodes.has(code)) {
        const prefix = bug.code.split("-")[0];
        do {
          code = `${prefix}-${String(nextNumber++).padStart(3, "0")}`;
        } while (usedCodes.has(code));
      }
      usedCodes.add(code);
      return code === bug.code ? bug : { ...bug, code };
    },
  );
  const renamed = new Map(bugs.map((b) => [b.id, b.code]));

  // Casos de exemplo: códigos CT-<número da demanda>-N sem repetir os que a pessoa já criou.
  const taskNumber = target.code.split("-").pop() ?? "104";
  const usedCaseNumbers = new Set(
    existingCases.map((tc) => Number.parseInt(tc.code.split("-").pop() ?? "", 10)),
  );
  let caseNumber = 1;
  const seedCases = SEED_TEST_CASES_TSK104.map((tc) => {
    while (usedCaseNumbers.has(caseNumber)) caseNumber += 1;
    usedCaseNumbers.add(caseNumber);
    return { ...tc, code: `CT-${taskNumber}-${caseNumber++}` };
  });
  // O selo "Bug de … · falha em CT-…" acompanha o código final de cada caso.
  const caseCodeByBug = new Map<string, string>();
  for (const tc of seedCases) {
    for (const ex of tc.executions) {
      if (ex.bugTaskId) caseCodeByBug.set(ex.bugTaskId, tc.code);
    }
  }
  const linkedBugs = bugs.map((bug) =>
    bug.foundIn && caseCodeByBug.has(bug.id)
      ? {
          ...bug,
          foundIn: {
            ...bug.foundIn,
            taskCode: target.code,
            caseCode: caseCodeByBug.get(bug.id) as string,
          },
        }
      : bug,
  );

  try {
    window.localStorage.setItem(SEED_TESTS_FLAG, "1");
  } catch {
    // sem armazenamento: os exemplos só valem nesta sessão
  }
  return {
    ...map,
    [projectId]: [
      ...list.map((t) =>
        t.id === target.id
          ? {
              ...t,
              testCases: [...seedCases, ...existingCases],
              blocked:
                t.blocked ??
                (renamed.has("tsk-109")
                  ? {
                      reasonType: "dependency" as const,
                      blockingTaskId: "tsk-109",
                      note: `Aguardando correção de ${renamed.get("tsk-109")}`,
                      blockedAt: "13 de dez · 09:40",
                    }
                  : undefined),
            }
          : t,
      ),
      ...linkedBugs,
    ],
  };
}

function loadInitialProjectTasks(): Record<string, Task[]> {
  try {
    const rawMap = window.localStorage.getItem(PROJECT_TASKS_KEY);
    if (rawMap) {
      const parsed = JSON.parse(rawMap) as Record<string, Task[]>;
      if (parsed && typeof parsed === "object") {
        return withSeedTestCases({ ...PROJECT_SEED_TASKS, ...parsed });
      }
    }
    const legacy = window.localStorage.getItem(STORAGE_KEY);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy) as Task[];
      if (Array.isArray(parsedLegacy)) {
        return withSeedTestCases({
          ...PROJECT_SEED_TASKS,
          "core-platform-api": parsedLegacy,
        });
      }
    }
  } catch {
    // fallback to seed tasks
  }
  return PROJECT_SEED_TASKS;
}

function loadInitialColumns(): ColumnDef[] {
  try {
    const raw = window.localStorage.getItem(COLUMNS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ColumnDef[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // A raia de teste se chamava "Em QA" na primeira versão desta branch.
        const renamed = parsed.map((col) =>
          col.id === "qa" && col.title === "Em QA" ? { ...col, title: "Em Teste" } : col,
        );
        if (renamed.some((col, i) => col !== parsed[i])) return renamed;
        // Migração: quadros salvos antes da etapa de teste ganham "Em Teste" logo após o Code Review.
        const reviewIdx = parsed.findIndex((col) => col.id === "code_review");
        if (reviewIdx >= 0 && !parsed.some((col) => col.id === "qa")) {
          const qaColumn = COLUMNS.find((col) => col.id === "qa");
          if (qaColumn) {
            return [
              ...parsed.slice(0, reviewIdx + 1),
              qaColumn,
              ...parsed.slice(reviewIdx + 1),
            ];
          }
        }
        return parsed;
      }
    }
  } catch {
    // fallback to default columns
  }
  return COLUMNS;
}

function loadInitialAutomations(): AutomationRule[] {
  try {
    const raw = window.localStorage.getItem(AUTOMATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AutomationRule[];
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((r) => Boolean(r.triggerType))
      ) {
        // Migração: inclui a regra "PR aprovado → Em Teste" se ainda não existir.
        const hasApprovedRule = parsed.some((r) => r.triggerType === "pr_approved");
        const approvedRule = INITIAL_AUTOMATIONS.find((r) => r.id === "auto-pr-approved");
        if (!hasApprovedRule && approvedRule && loadInitialColumns().some((col) => col.id === "qa")) {
          const mergeIdx = parsed.findIndex((r) => r.triggerType === "pr_merged");
          const at = mergeIdx >= 0 ? mergeIdx : parsed.length;
          return [...parsed.slice(0, at), approvedRule, ...parsed.slice(at)];
        }
        return parsed;
      }
    }
  } catch {
    // fallback to default rules
  }
  return INITIAL_AUTOMATIONS;
}

function loadInitialGithubConfig(): GitHubConfig {
  try {
    const raw = window.localStorage.getItem(GITHUB_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GitHubConfig>;
      if (parsed && typeof parsed.repo === "string") {
        return { ...INITIAL_GITHUB_CONFIG, ...parsed };
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_GITHUB_CONFIG;
}

function loadInitialWebhookLogs(): WebhookLogEntry[] {
  try {
    const raw = window.localStorage.getItem(WEBHOOK_LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WebhookLogEntry[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_WEBHOOK_LOGS;
}

function loadInitialNamingConfig(): NamingConfig {
  try {
    const raw = window.localStorage.getItem(NAMING_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NamingConfig>;
      if (parsed && typeof parsed.prefix === "string") {
        return { ...INITIAL_NAMING_CONFIG, ...parsed };
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_NAMING_CONFIG;
}

function loadInitialProjects(): ProjectInfo[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectInfo[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return PROJECT_LIST;
}

function loadInitialAssignees(): Assignee[] {
  try {
    const raw = window.localStorage.getItem(ASSIGNEES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Assignee[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((member) => {
          const seed = ASSIGNEES.find((a) => a.id === member.id);
          return {
            ...member,
            githubUsername: member.githubUsername ?? seed?.githubUsername,
            isRepoCollaborator:
              typeof member.isRepoCollaborator === "boolean"
                ? member.isRepoCollaborator
                : (seed?.isRepoCollaborator ?? true),
            isAdmin:
              typeof member.isAdmin === "boolean"
                ? member.isAdmin
                : (seed?.isAdmin ?? false),
            active:
              typeof member.active === "boolean"
                ? member.active
                : (seed?.active ?? true),
            projectIds: Array.isArray(member.projectIds)
              ? member.projectIds
              : (seed?.projectIds ?? PROJECT_LIST.map((p) => p.id)),
          };
        });
      }
    }
  } catch {
    // fallback
  }
  return ASSIGNEES;
}

function loadInitialCurrentUserId(): string {
  try {
    const stored = window.localStorage.getItem(CURRENT_USER_KEY);
    if (stored) return stored;
  } catch {
    // fallback
  }
  return ASSIGNEES[0].id;
}

function loadInitialRefinementConfig(): RefinementConfig {
  try {
    const raw = window.localStorage.getItem(REFINEMENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RefinementConfig>;
      if (parsed && typeof parsed.enabled === "boolean") {
        return { ...INITIAL_REFINEMENT_CONFIG, ...parsed };
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_REFINEMENT_CONFIG;
}

function loadInitialTheme(): "dark" | "light" {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // default dark
  }
  return "dark";
}

function loadInitialCompact(): boolean {
  try {
    return window.localStorage.getItem(DENSITY_KEY) === "compact";
  } catch {
    return false;
  }
}

interface TaskDropTarget {
  columnId: ColumnId;
  targetTaskId: string | null;
  placement: "before" | "after";
}

function loadInitialCycles(): Cycle[] {
  try {
    const raw = window.localStorage.getItem(CYCLES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Cycle[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_CYCLES;
}

function loadInitialCyclesEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(CYCLES_ENABLED_KEY);
    if (raw === "false") return false;
  } catch {
    // default true
  }
  return true;
}

function formatActivityTime() {
  const now = new Date();
  return `Hoje · ${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;
}

function loadInitialScreen():
  | "login"
  | "selector"
  | "workspace"
  | "admin"
  | "profile"
  | "superadmin" {
  try {
    if (window.localStorage.getItem(AUTH_KEY) === "logged_out") {
      return "login";
    }
  } catch {
    // fallback
  }
  return "selector";
}

export function KanbanBoard() {
  const [screen, setScreen] = useState<
    "login" | "selector" | "workspace" | "admin" | "profile" | "superadmin"
  >(loadInitialScreen);
  const [tenants, setTenants] = useState<TenantAccount[]>(INITIAL_TENANTS);
  const [saasPlans, setSaasPlans] = useState<SaasPlanDef[]>(INITIAL_SAAS_PLANS);
  const [previousScreen, setPreviousScreen] = useState<
    "selector" | "workspace" | "admin"
  >("workspace");
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(ADMIN_AUDIT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminAuditEntry[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_ADMIN_AUDIT_LOGS;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_AUDIT_KEY, JSON.stringify(auditLogs));
    } catch {
      // ignore
    }
  }, [auditLogs]);

  function logAdminAction(
    action: string,
    target: string,
    category: AdminAuditEntry["category"] = "system",
  ) {
    setAuditLogs((curr) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: formatActivityTime(),
        actorName: currentUser.name,
        action,
        target,
        category,
      },
      ...curr.slice(0, 49),
    ]);
  }
  const [projects, setProjects] = useState<ProjectInfo[]>(loadInitialProjects);
  const [assignees, setAssignees] = useState<Assignee[]>(loadInitialAssignees);
  const [currentUserId, setCurrentUserId] = useState<string>(
    loadInitialCurrentUserId,
  );
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<"all" | "unread">("all");
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [notifications, setNotifications] = useState<
    {
      id: string;
      kind: "pr" | "comment" | "merged";
      taskCode?: string;
      title: string;
      body: string;
      time: string;
      read: boolean;
      taskId?: string;
    }[]
  >([
    {
      id: "n-1",
      kind: "pr",
      taskCode: "TSK-106",
      title: "Revisão de PR solicitada",
      body: "Daniel Mendes solicitou sua revisão no PR #42.",
      time: "12 min",
      read: false,
      taskId: "tsk-106",
    },
    {
      id: "n-2",
      kind: "comment",
      taskCode: "TSK-104",
      title: "Novo comentário",
      body: "Janela de transição JWKS definida em 24h durante rotação.",
      time: "48 min",
      read: false,
      taskId: "tsk-104",
    },
    {
      id: "n-3",
      kind: "merged",
      taskCode: "TSK-108",
      title: "PR #41 mergeado na main",
      body: "Card movido automaticamente para Concluído via webhook.",
      time: "2 h",
      read: true,
      taskId: "tsk-108",
    },
  ]);

  useEffect(() => {
    if (!notifOpen) return;
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setNotifOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [notifOpen]);

  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const [refinementConfig, setRefinementConfig] = useState<RefinementConfig>(
    loadInitialRefinementConfig,
  );
  const [cycles, setCycles] = useState<Cycle[]>(loadInitialCycles);
  const [cyclesEnabled, setCyclesEnabled] = useState<boolean>(
    loadInitialCyclesEnabled,
  );
  const [taskTypes, setTaskTypes] = useState<TaskTypeDef[]>(() => {
    try {
      const raw = window.localStorage.getItem(TASK_TYPES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TaskTypeDef[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_TASK_TYPES;
  });
  const [priorities, setPriorities] = useState<PriorityDef[]>(() => {
    try {
      const raw = window.localStorage.getItem(PRIORITIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PriorityDef[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_PRIORITIES;
  });
  const [taskSizes, setTaskSizes] = useState<TaskSizeDef[]>(() => {
    try {
      const raw = window.localStorage.getItem(TASK_SIZES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TaskSizeDef[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_TASK_SIZES;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(TASK_TYPES_KEY, JSON.stringify(taskTypes));
    } catch {
      // ignore
    }
  }, [taskTypes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRIORITIES_KEY, JSON.stringify(priorities));
    } catch {
      // ignore
    }
  }, [priorities]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TASK_SIZES_KEY, JSON.stringify(taskSizes));
    } catch {
      // ignore
    }
  }, [taskSizes]);
  const [columns, setColumns] = useState<ColumnDef[]>(loadInitialColumns);
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>(
    loadInitialProjectTasks,
  );
  const [automations, setAutomations] =
    useState<AutomationRule[]>(loadInitialAutomations);
  const [githubConfig, setGithubConfig] = useState<GitHubConfig>(
    loadInitialGithubConfig,
  );
  const [namingConfig, setNamingConfig] = useState<NamingConfig>(
    loadInitialNamingConfig,
  );
  const [webhookLogs, setWebhookLogs] = useState<WebhookLogEntry[]>(
    loadInitialWebhookLogs,
  );
  const [theme, setTheme] = useState<"dark" | "light">(loadInitialTheme);
  const [compactMode, setCompactMode] = useState<boolean>(loadInitialCompact);
  const [activeView, setActiveView] = useState<NavView>("kanban");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState(
    () => loadInitialProjects()[0]?.id ?? PROJECT_LIST[0]?.id ?? "",
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TaskType>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | Priority>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [cycleFilter, setCycleFilter] = useState<string>("all");
  const [onlyWithPr, setOnlyWithPr] = useState(false);

  // Drag and drop (tasks & columns)
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [taskDropTarget, setTaskDropTarget] = useState<TaskDropTarget | null>(
    null,
  );
  const [draggedColId, setDraggedColId] = useState<ColumnId | null>(null);
  const [dragOverColId, setDragOverColId] = useState<ColumnId | null>(null);

  // Column editing, creation & inline quick-add
  const [openColMenuId, setOpenColMenuId] = useState<ColumnId | null>(null);
  const [editingColId, setEditingColId] = useState<ColumnId | null>(null);
  const [editingColTitle, setEditingColTitle] = useState("");
  const [pendingDeleteCol, setPendingDeleteCol] = useState<ColumnDef | null>(
    null,
  );
  const [newColumnModalOpen, setNewColumnModalOpen] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [newColumnColor, setNewColumnColor] = useState(COLUMN_COLORS[1].value);

  const [quickAddColId, setQuickAddColId] = useState<ColumnId | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState("");

  const editInputRef = useRef<HTMLInputElement | null>(null);
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  // Modals & notifications
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [newTaskColumn, setNewTaskColumn] = useState<ColumnId | null>(null);
  const [importMdOpen, setImportMdOpen] = useState(false);
  const [pendingDelete, setPendingDelete] =
    useState<PendingDeleteAction | null>(null);
  const [gateNotice, setGateNotice] = useState<{
    title: string;
    message: string;
    taskId?: string;
    tone?: "warning" | "success";
  } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  function showGateNotice(message: string, taskId?: string) {
    setGateNotice({
      title: "Refinamento obrigatório",
      message,
      taskId,
      tone: "warning",
    });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setGateNotice(null);
    }, 5500);
  }

  function showSystemNotice(title: string, message: string) {
    setGateNotice({ title, message, tone: "success" });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setGateNotice(null);
    }, 4500);
  }

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const emptyProjectFallback: ProjectInfo = {
    id: "",
    name: "KROMA",
    shortCode: "KM",
    prefix: "KRM",
    category: "Desenvolvimento",
    repo: "",
    webhookActive: false,
    accentGradient: "linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)",
  };
  const activeProject =
    projects.find((p) => p.id === activeProjectId) ??
    projects[0] ??
    PROJECT_LIST[0] ??
    emptyProjectFallback;

  const tasks = useMemo(
    () => tasksByProject[activeProject.id] ?? [],
    [tasksByProject, activeProject.id],
  );

  function setTasks(updater: Task[] | ((current: Task[]) => Task[])) {
    setTasksByProject((prev) => {
      const currentList = prev[activeProject.id] ?? [];
      const nextList =
        typeof updater === "function" ? updater(currentList) : updater;
      return {
        ...prev,
        [activeProject.id]: nextList,
      };
    });
  }

  const taskCountsByProject = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of projects) {
      counts[p.id] = (tasksByProject[p.id] ?? []).length;
    }
    return counts;
  }, [projects, tasksByProject]);

  const assigneesById = useMemo(
    () => new Map(assignees.map((a) => [a.id, a])),
    [assignees],
  );

  const currentUser =
    assignees.find((a) => a.id === currentUserId) ??
    assignees[0] ??
    ASSIGNEES[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENT_USER_KEY, currentUser.id);
    } catch {
      // ignore
    }
  }, [currentUser.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    } catch {
      // ignore
    }
  }, [projects]);

  const cloudHydratedRef = useRef(false);

  // Carrega o estado compartilhado do Supabase (se configurado) ao abrir o app
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;

    void loadCloudWorkspaceState().then((res) => {
      if (cancelled) return;
      if (res?.payload) {
        const d = res.payload;
        if (Array.isArray(d.projects)) {
          const nextProjects = d.projects as ProjectInfo[];
          setProjects(nextProjects);
          if (nextProjects.length > 0) {
            setActiveProjectId((curr) =>
              nextProjects.some((p) => p.id === curr)
                ? curr
                : nextProjects[0].id,
            );
          }
        }
        if (d.tasksByProject && typeof d.tasksByProject === "object") {
          setTasksByProject(d.tasksByProject as Record<string, Task[]>);
        }
        if (Array.isArray(d.columns) && d.columns.length > 0) {
          setColumns(d.columns as ColumnDef[]);
        }
        if (Array.isArray(d.cycles)) {
          setCycles(d.cycles as Cycle[]);
        }
        if (typeof d.cyclesEnabled === "boolean") {
          setCyclesEnabled(d.cyclesEnabled);
        }
        if (Array.isArray(d.assignees) && d.assignees.length > 0) {
          setAssignees(d.assignees as Assignee[]);
        }
        if (d.refinementConfig && typeof d.refinementConfig === "object") {
          setRefinementConfig(d.refinementConfig as RefinementConfig);
        }
        if (Array.isArray(d.taskTypes) && d.taskTypes.length > 0) {
          setTaskTypes(d.taskTypes as TaskTypeDef[]);
        }
        if (Array.isArray(d.priorities) && d.priorities.length > 0) {
          setPriorities(d.priorities as PriorityDef[]);
        }
        if (Array.isArray(d.taskSizes) && d.taskSizes.length > 0) {
          setTaskSizes(d.taskSizes as TaskSizeDef[]);
        }
        if (Array.isArray(d.automations)) {
          setAutomations(d.automations as AutomationRule[]);
        }
        if (d.githubConfig && typeof d.githubConfig === "object") {
          setGithubConfig(d.githubConfig as GitHubConfig);
        }
        if (d.namingConfig && typeof d.namingConfig === "object") {
          setNamingConfig(d.namingConfig as NamingConfig);
        }
        if (Array.isArray(d.webhookLogs)) {
          setWebhookLogs(d.webhookLogs as WebhookLogEntry[]);
        }
        if (Array.isArray(d.adminAuditLogs)) {
          setAuditLogs(d.adminAuditLogs as AdminAuditEntry[]);
        }
      }
      cloudHydratedRef.current = true;
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Salva automaticamente no Supabase (debounced) após a carga inicial
  useEffect(() => {
    if (!isSupabaseConfigured() || !cloudHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      void saveCloudWorkspaceState({
        projects,
        tasksByProject,
        columns,
        cycles,
        cyclesEnabled,
        assignees,
        refinementConfig,
        taskTypes,
        priorities,
        taskSizes,
        automations,
        githubConfig,
        namingConfig,
        webhookLogs,
        adminAuditLogs: auditLogs,
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
    projects,
    tasksByProject,
    columns,
    cycles,
    cyclesEnabled,
    assignees,
    refinementConfig,
    taskTypes,
    priorities,
    taskSizes,
    automations,
    githubConfig,
    namingConfig,
    webhookLogs,
    auditLogs,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ASSIGNEES_KEY, JSON.stringify(assignees));
    } catch {
      // ignore
    }
  }, [assignees]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        REFINEMENT_KEY,
        JSON.stringify(refinementConfig),
      );
    } catch {
      // ignore
    }
  }, [refinementConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CYCLES_KEY, JSON.stringify(cycles));
    } catch {
      // ignore
    }
  }, [cycles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CYCLES_ENABLED_KEY,
        cyclesEnabled ? "true" : "false",
      );
    } catch {
      // ignore
    }
  }, [cyclesEnabled]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          PROJECT_TASKS_KEY,
          JSON.stringify(tasksByProject),
        );
      } catch {
        // ignore storage quota errors
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [tasksByProject]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLUMNS_KEY, JSON.stringify(columns));
    } catch {
      // ignore
    }
  }, [columns]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        AUTOMATIONS_KEY,
        JSON.stringify(automations),
      );
    } catch {
      // ignore
    }
  }, [automations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        GITHUB_CONFIG_KEY,
        JSON.stringify(githubConfig),
      );
    } catch {
      // ignore
    }
  }, [githubConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        WEBHOOK_LOGS_KEY,
        JSON.stringify(webhookLogs),
      );
    } catch {
      // ignore
    }
  }, [webhookLogs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        NAMING_CONFIG_KEY,
        JSON.stringify(namingConfig),
      );
    } catch {
      // ignore
    }
  }, [namingConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        DENSITY_KEY,
        compactMode ? "compact" : "default",
      );
    } catch {
      // ignore
    }
  }, [compactMode]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#090a0e" : "#f5f6fa");
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (editingColId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingColId]);

  useEffect(() => {
    if (quickAddColId && quickAddInputRef.current) {
      quickAddInputRef.current.focus();
    }
  }, [quickAddColId]);

  useEffect(() => {
    if (!openColMenuId) return;
    function handleOutsideClick() {
      setOpenColMenuId(null);
    }
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, [openColMenuId]);

  useEffect(() => {
    if (!userMenuOpen) return;
    function handleMouseDown(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setUserMenuOpen(false);
    }
    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!newColumnModalOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setNewColumnModalOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [newColumnModalOpen]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      typeFilter !== "all" ||
      priorityFilter !== "all" ||
      assigneeFilter !== "all" ||
      (cyclesEnabled && cycleFilter !== "all") ||
      onlyWithPr,
  );

  function clearAllFilters() {
    setSearchQuery("");
    setTypeFilter("all");
    setPriorityFilter("all");
    setAssigneeFilter("all");
    setCycleFilter("all");
    setOnlyWithPr(false);
  }

  const childTasksByParentId = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (t.parentId) {
        const list = map.get(t.parentId) ?? [];
        list.push(t);
        map.set(t.parentId, list);
      }
    }
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (task.parentId) return false;
      if (typeFilter !== "all" && task.type !== typeFilter) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter)
        return false;
      if (
        assigneeFilter !== "all" &&
        task.assigneeId !== assigneeFilter &&
        task.reviewerId !== assigneeFilter &&
        task.qaId !== assigneeFilter
      )
        return false;
      if (cyclesEnabled && cycleFilter !== "all") {
        if (cycleFilter === "none" && task.cycleId) return false;
        if (cycleFilter !== "none" && task.cycleId !== cycleFilter)
          return false;
      }
      if (onlyWithPr && !task.pr) return false;
      if (query) {
        const haystack = [
          task.code,
          task.title,
          task.description,
          task.branch ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [
    tasks,
    searchQuery,
    typeFilter,
    priorityFilter,
    assigneeFilter,
    cyclesEnabled,
    cycleFilter,
    onlyWithPr,
  ]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  const nextTaskCode = useMemo(
    () => getNextTaskCode(tasks, namingConfig),
    [tasks, namingConfig],
  );

  function createMoveActivity(
    fromColumnId: ColumnId,
    toColumnId: ColumnId,
  ): TaskActivity {
    const fromTitle =
      columns.find((c) => c.id === fromColumnId)?.title ?? fromColumnId;
    const toTitle =
      columns.find((c) => c.id === toColumnId)?.title ?? toColumnId;
    return {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorId: currentUser.id,
      action: `moveu de ${fromTitle} para ${toTitle}`,
      createdAt: formatActivityTime(),
    };
  }

  function moveTaskToColumn(taskId: string, targetColumn: ColumnId) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.columnId === targetColumn) return;

    const gate = checkRefinementGate(
      task,
      targetColumn,
      columns,
      refinementConfig,
      childTasksByParentId.get(task.id)?.length ?? 0,
    );
    if (!gate.allowed) {
      showGateNotice(
        `${task.code} precisa concluir o refinamento antes de ir para ${gate.targetTitle}. Falta: ${gate.missing.join(", ")}.`,
        task.id,
      );
      return;
    }
    const testGate = checkTestGate(task, targetColumn, columns, tasks);
    if (!testGate.allowed) {
      showGateNotice(testGate.message, task.id);
      return;
    }

    const entry = createMoveActivity(task.columnId, targetColumn);
    setTasks((current) =>
      current.map((item) =>
        item.id === taskId
          ? {
              ...item,
              columnId: targetColumn,
              activities: [entry, ...(item.activities ?? [])],
            }
          : item,
      ),
    );
  }

  function reorderTask(
    taskId: string,
    targetColumnId: ColumnId,
    targetTaskId: string | null,
    placement: "before" | "after",
  ) {
    const moving = tasks.find((t) => t.id === taskId);
    if (!moving) return;

    const gate = checkRefinementGate(
      moving,
      targetColumnId,
      columns,
      refinementConfig,
      childTasksByParentId.get(moving.id)?.length ?? 0,
    );
    if (!gate.allowed) {
      showGateNotice(
        `${moving.code} precisa concluir o refinamento antes de ir para ${gate.targetTitle}. Falta: ${gate.missing.join(", ")}.`,
        moving.id,
      );
      return;
    }
    const testGate = checkTestGate(moving, targetColumnId, columns, tasks);
    if (!testGate.allowed) {
      showGateNotice(testGate.message, moving.id);
      return;
    }

    const columnChanged = moving.columnId !== targetColumnId;
    const moveEntry = columnChanged
      ? createMoveActivity(moving.columnId, targetColumnId)
      : null;

    setTasks((current) => {
      const target = current.find((t) => t.id === taskId);
      if (!target) return current;

      const withoutMoving = current.filter((t) => t.id !== taskId);
      const updatedTask: Task = {
        ...target,
        columnId: targetColumnId,
        activities: moveEntry
          ? [moveEntry, ...(target.activities ?? [])]
          : target.activities,
      };

      if (targetTaskId && targetTaskId !== taskId) {
        const targetIndex = withoutMoving.findIndex(
          (t) => t.id === targetTaskId,
        );
        if (targetIndex !== -1) {
          const insertIndex =
            placement === "before" ? targetIndex : targetIndex + 1;
          const next = [...withoutMoving];
          next.splice(insertIndex, 0, updatedTask);
          return next;
        }
      }

      return [...withoutMoving, updatedTask];
    });
  }

  function reorderColumns(sourceColId: ColumnId, targetColId: ColumnId) {
    if (sourceColId === targetColId) return;
    setColumns((current) => {
      const fromIndex = current.findIndex((c) => c.id === sourceColId);
      const toIndex = current.findIndex((c) => c.id === targetColId);
      if (fromIndex < 0 || toIndex < 0) return current;
      const copy = [...current];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }

  function handleUpdateTask(updated: Task) {
    setTasks((current) =>
      current.map((task) => (task.id === updated.id ? updated : task)),
    );
  }

  function handlePatchTask(taskId: string, patch: Partial<Task>) {
    let moveEntry: TaskActivity | null = null;
    if (patch.columnId) {
      const existing = tasks.find((t) => t.id === taskId);
      if (existing) {
        const merged = { ...existing, ...patch, columnId: existing.columnId };
        const gate = checkRefinementGate(
          merged,
          patch.columnId,
          columns,
          refinementConfig,
          childTasksByParentId.get(existing.id)?.length ?? 0,
        );
        if (!gate.allowed) {
          showGateNotice(
            `${existing.code} precisa concluir o refinamento antes de ir para ${gate.targetTitle}. Falta: ${gate.missing.join(", ")}.`,
            existing.id,
          );
          return;
        }
        const testGate = checkTestGate(existing, patch.columnId, columns, tasks);
        if (!testGate.allowed) {
          showGateNotice(testGate.message, existing.id);
          return;
        }
        if (existing.columnId !== patch.columnId) {
          moveEntry = createMoveActivity(existing.columnId, patch.columnId);
        }
      }
    }

    setTasks((current) =>
      current.map((task) =>
        task.id === taskId
          ? {
              ...task,
              ...patch,
              activities: moveEntry
                ? [moveEntry, ...(task.activities ?? [])]
                : task.activities,
            }
          : task,
      ),
    );
  }

  function handleBulkPatchTasks(taskIds: string[], patch: BulkTaskPatch) {
    const idSet = new Set(taskIds);
    let blockedCount = 0;

    setTasks((current) =>
      current.map((task) => {
        if (!idSet.has(task.id)) return task;
        if (patch.columnId) {
          const gate = checkRefinementGate(
            task,
            patch.columnId,
            columns,
            refinementConfig,
            childTasksByParentId.get(task.id)?.length ?? 0,
          );
          if (
            !gate.allowed ||
            !checkTestGate(task, patch.columnId, columns, current).allowed
          ) {
            blockedCount += 1;
            const { columnId: _ignored, ...rest } = patch;
            return { ...task, ...rest };
          }
        }
        return { ...task, ...patch };
      }),
    );

    if (blockedCount > 0) {
      const firstColTitle = columns[0]?.title ?? "Backlog";
      showGateNotice(
        `${blockedCount} ${
          blockedCount === 1
            ? "demanda permaneceu"
            : "demandas permaneceram"
        } fora da raia escolhida: refinamento incompleto (${firstColTitle}) ou casos de teste pendentes.`,
      );
    }
  }

  function handleBulkDeleteTasks(taskIds: string[]) {
    if (taskIds.length === 0) return;
    const count = taskIds.length;
    setPendingDelete({
      title: count === 1 ? "Excluir tarefa" : `Excluir ${count} tarefas`,
      description:
        count === 1
          ? "Tem certeza que deseja excluir a tarefa selecionada? Esta ação não pode ser desfeita."
          : `Tem certeza que deseja excluir as ${count} tarefas selecionadas? Esta ação não pode ser desfeita.`,
      confirmLabel: count === 1 ? "Excluir tarefa" : `Excluir ${count} tarefas`,
      onConfirm: () => {
        const idSet = new Set(taskIds);
        setTasks((current) => current.filter((task) => !idSet.has(task.id)));
        if (selectedTaskId && idSet.has(selectedTaskId)) {
          setSelectedTaskId(null);
        }
        showSystemNotice(
          count === 1 ? "Tarefa excluída" : "Tarefas excluídas",
          count === 1
            ? "A tarefa selecionada foi removida do projeto."
            : `${count} tarefas foram removidas do projeto.`,
        );
      },
    });
  }

  function handleDeleteTask(taskId: string) {
    const target = tasks.find((t) => t.id === taskId);
    const isSubtask = Boolean(target?.parentId);
    setPendingDelete({
      title: isSubtask ? "Excluir subtarefa" : "Excluir tarefa",
      description: target
        ? `Tem certeza que deseja excluir ${isSubtask ? "a subtarefa" : "a demanda"} "${target.code} — ${target.title}"? Esta ação não pode ser desfeita.`
        : "Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita.",
      confirmLabel: isSubtask ? "Excluir subtarefa" : "Excluir tarefa",
      onConfirm: () => {
        setTasks((current) =>
          current.filter(
            (task) => task.id !== taskId && task.parentId !== taskId,
          ),
        );
        if (selectedTaskId === taskId) {
          setSelectedTaskId(target?.parentId ?? null);
        }
        showSystemNotice(
          isSubtask ? "Subtarefa excluída" : "Tarefa excluída",
          target
            ? `${target.code} foi excluída com sucesso.`
            : "Item excluído com sucesso.",
        );
      },
    });
  }

  function handleCreateTask(newTask: Task) {
    setTasks((current) => [...current, newTask]);
  }

  function handleImportMarkdown(payload: ImportMarkdownPayload) {
    if (payload.tasks.length === 0) return;

    const nowTs = Date.now();
    const dueTarget = new Date(nowTs + 7 * 24 * 60 * 60 * 1000);
    const defaultDue = `${String(dueTarget.getDate()).padStart(2, "0")}/${String(
      dueTarget.getMonth() + 1,
    ).padStart(2, "0")}/${dueTarget.getFullYear()}`;

    setTasks((current) => {
      const firstCode = getNextTaskCode(current, namingConfig);
      const numMatch = firstCode.match(/(\d+)$/);
      let nextSeq = numMatch ? Number(numMatch[1]) : current.length + 1;

      const created: Task[] = payload.tasks.map((item, idx) => {
        const code = formatTaskCode(nextSeq + idx, namingConfig);
        return {
          id: `${code.toLowerCase()}-${nowTs}-${idx}`,
          code,
          title: item.title,
          description: item.description,
          type: item.type,
          priority: item.priority,
          size: item.size,
          columnId: payload.columnId,
          assigneeId: payload.assigneeId,
          cycleId: payload.cycleId,
          dueDate: defaultDue,
          checklist: item.subtasks.map((sub, subIdx) => ({
            id: `chk-${nowTs}-${idx}-${subIdx}`,
            label: sub.title,
            done: sub.done,
          })),
          activities: [
            {
              id: `act-${nowTs}-${idx}`,
              actorId: currentUser.id,
              action: "importou esta tarefa via Markdown (.md)",
              createdAt: new Date(nowTs).toISOString(),
            },
          ],
        };
      });

      return [...current, ...created];
    });

    setGateNotice({
      title: "Importação concluída",
      message: `${payload.tasks.length} ${
        payload.tasks.length === 1
          ? "tarefa importada"
          : "tarefas importadas"
      } a partir do arquivo Markdown.`,
    });
  }

  /** Bug aberto pelo QA a partir de uma falha de caso de teste. */
  function handleCreateBugFromTest(
    origin: Task,
    draft: BugDraft,
  ): { id: string; code: string } {
    const code = getNextTaskCode(tasks, namingConfig);
    const id = `${code.toLowerCase()}-${Date.now()}`;
    const bugType =
      taskTypes.find((t) => t.id === "bug")?.id ?? taskTypes[0]?.id ?? "bug";
    const startColumn =
      columns.find((c) => c.id === "todo")?.id ??
      columns[1]?.id ??
      columns[0]?.id ??
      "todo";
    const bug: Task = {
      id,
      code,
      title: draft.title,
      description: draft.description,
      type: bugType,
      priority: draft.priority,
      columnId: startColumn,
      assigneeId: draft.assigneeId,
      reviewerId: origin.reviewerId,
      qaId: origin.qaId,
      cycleId: origin.cycleId,
      dueDate: origin.dueDate,
      checklist: [],
      foundIn: {
        taskId: origin.id,
        taskCode: origin.code,
        caseCode: draft.caseCode,
      },
      activities: [
        {
          id: `act-${Date.now()}`,
          actorId: currentUser.id,
          action: `abriu este bug a partir da falha em ${draft.caseCode} (${origin.code})`,
          createdAt: formatActivityTime(),
        },
      ],
    };
    setTasks((current) => [...current, bug]);
    return { id, code };
  }

  function handleCreateSubtask(
    parentTask: Task,
    title: string,
    done = false,
  ): string {
    const code = getNextTaskCode(tasks, namingConfig);
    const id = `${code.toLowerCase()}-${Date.now()}`;
    const doneColId = columns[columns.length - 1]?.id ?? "done";
    const todoColId = columns[1]?.id ?? columns[0]?.id ?? "todo";
    const childTask: Task = {
      id,
      code,
      title,
      description: `Subtarefa vinculada a ${parentTask.code} — ${parentTask.title}.`,
      type: parentTask.type,
      priority: parentTask.priority,
      columnId: done ? doneColId : todoColId,
      assigneeId: parentTask.assigneeId,
      reviewerId: parentTask.reviewerId,
      qaId: parentTask.qaId,
      cycleId: parentTask.cycleId,
      parentId: parentTask.id,
      dueDate: parentTask.dueDate,
      checklist: [],
      activities: [
        {
          id: `act-${Date.now()}`,
          actorId: currentUser.id,
          action: `criou esta subtarefa vinculada a ${parentTask.code}`,
          createdAt: formatActivityTime(),
        },
      ],
    };
    setTasks((current) => [...current, childTask]);
    return id;
  }

  function handleToggleChildDone(childTaskId: string) {
    const doneColId = columns[columns.length - 1]?.id ?? "done";
    const todoColId = columns[1]?.id ?? columns[0]?.id ?? "todo";
    setTasks((current) =>
      current.map((t) =>
        t.id === childTaskId
          ? {
              ...t,
              columnId: t.columnId === doneColId ? todoColId : doneColId,
            }
          : t,
      ),
    );
  }

  function handleQuickAddSubmit(e: React.FormEvent, columnId: ColumnId) {
    e.preventDefault();
    const trimmed = quickAddTitle.trim();
    if (!trimmed) return;

    const newTask: Task = {
      id: `${nextTaskCode.toLowerCase()}-${Date.now()}`,
      code: nextTaskCode,
      title: trimmed,
      description:
        "Especificação técnica e critérios de aceite a definir com a equipe.",
      type: "feature",
      priority: "medium",
      columnId,
      assigneeId: assignees[0]?.id ?? "mc",
      dueDate: "24 de dez",
      checklist: [
        { id: "c1", label: "Implementar alteração principal", done: false },
      ],
    };

    handleCreateTask(newTask);
    setQuickAddTitle("");
    quickAddInputRef.current?.focus();
  }

  // Column operations
  function startRenamingColumn(col: ColumnDef) {
    setOpenColMenuId(null);
    setEditingColId(col.id);
    setEditingColTitle(col.title);
  }

  function commitColumnRename() {
    if (!editingColId) return;
    const trimmed = editingColTitle.trim();
    if (trimmed) {
      setColumns((current) =>
        current.map((col) =>
          col.id === editingColId ? { ...col, title: trimmed } : col,
        ),
      );
    }
    setEditingColId(null);
    setEditingColTitle("");
  }

  function updateColumnColor(colId: ColumnId, dotColor: string) {
    setColumns((current) =>
      current.map((col) => (col.id === colId ? { ...col, dotColor } : col)),
    );
  }

  function updateColumnWipLimit(colId: ColumnId, nextLimit: number | undefined) {
    const normalized =
      nextLimit && nextLimit > 0 ? Math.min(99, nextLimit) : undefined;
    setColumns((current) =>
      current.map((col) =>
        col.id === colId ? { ...col, wipLimit: normalized } : col,
      ),
    );
  }

  function moveColumnByOffset(colId: ColumnId, offset: -1 | 1) {
    setColumns((current) => {
      const index = current.findIndex((c) => c.id === colId);
      const nextIndex = index + offset;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }
      const copy = [...current];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
    setOpenColMenuId(null);
  }

  function confirmDeleteColumn(
    colId: ColumnId,
    moveTasksToColumnId: ColumnId,
  ) {
    const col = columns.find((c) => c.id === colId);
    setTasks((current) =>
      current.map((task) =>
        task.columnId === colId
          ? { ...task, columnId: moveTasksToColumnId }
          : task,
      ),
    );
    setAutomations((current) =>
      current.map((rule) =>
        rule.targetColumn === colId
          ? { ...rule, targetColumn: moveTasksToColumnId }
          : rule,
      ),
    );
    setColumns((current) => current.filter((c) => c.id !== colId));
    showSystemNotice(
      "Coluna excluída",
      col
        ? `A coluna "${col.title}" foi excluída com sucesso.`
        : "A coluna foi excluída com sucesso.",
    );
  }

  function handleCreateColumn(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newColumnTitle.trim();
    if (!trimmed) return;
    const slug = trimmed
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const id = `${slug || "coluna"}_${Date.now()}`;
    setColumns((current) => [
      ...current,
      { id, title: trimmed, dotColor: newColumnColor },
    ]);
    setNewColumnTitle("");
    setNewColumnColor(COLUMN_COLORS[1].value);
    setNewColumnModalOpen(false);
  }

  function switchActiveProject(projectId: string, openWorkspace = true) {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;

    setActiveProjectId(target.id);
    setNamingConfig((curr) => ({ ...curr, prefix: target.prefix }));
    setGithubConfig((curr) => ({
      ...curr,
      repo: target.repo,
      webhookActive: target.webhookActive,
    }));
    setSelectedTaskId(null);
    clearAllFilters();
    if (openWorkspace) {
      setActiveView("kanban");
      setScreen("workspace");
    }
  }

  function handleCreateProject(newProject: ProjectInfo) {
    setProjects((curr) => [...curr, newProject]);
    setTasksByProject((curr) => ({ ...curr, [newProject.id]: [] }));
    setActiveProjectId(newProject.id);
    setNamingConfig((curr) => ({ ...curr, prefix: newProject.prefix }));
    setGithubConfig((curr) => ({
      ...curr,
      repo: newProject.repo,
      connected: false,
      webhookActive: false,
    }));
    setSelectedTaskId(null);
    clearAllFilters();
    setActiveView("kanban");
    setScreen("workspace");
  }

  function handleUpdateProjectById(
    projectId: string,
    patch: Partial<ProjectInfo>,
  ) {
    setProjects((current) =>
      current.map((proj) =>
        proj.id === projectId ? { ...proj, ...patch } : proj,
      ),
    );
    if (projectId === activeProject.id && patch.prefix) {
      setNamingConfig((curr) => ({ ...curr, prefix: patch.prefix! }));
    }
  }

  function handleDeleteProject(projectId: string) {
    if (projects.length <= 1) return;
    const target = projects.find((p) => p.id === projectId);
    setPendingDelete({
      title: "Excluir projeto",
      description: target
        ? `Tem certeza que deseja excluir o projeto "${target.name}" e todas as suas tarefas? Esta ação não pode ser desfeita.`
        : "Tem certeza que deseja excluir este projeto? Esta ação não pode ser desfeita.",
      confirmLabel: "Excluir projeto",
      onConfirm: () => {
        const remaining = projects.filter((p) => p.id !== projectId);
        setProjects(remaining);
        setTasksByProject((curr) => {
          const next = { ...curr };
          delete next[projectId];
          return next;
        });
        if (activeProjectId === projectId && remaining[0]) {
          setActiveProjectId(remaining[0].id);
        }
        showSystemNotice(
          "Projeto excluído",
          target
            ? `O projeto "${target.name}" foi excluído com sucesso.`
            : "O projeto foi excluído com sucesso.",
        );
      },
    });
  }

  function handleUpdateActiveProject(patch: Partial<ProjectInfo>) {
    handleUpdateProjectById(activeProject.id, patch);
  }

  function handleAddAssignee(member: Assignee) {
    setAssignees((current) => [...current, member]);
  }

  function handleUpdateAssignee(memberId: string, patch: Partial<Assignee>) {
    setAssignees((current) =>
      current.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
    );
  }

  function handleRemoveAssignee(memberId: string) {
    if (assignees.length <= 1) return;
    const fallback = assignees.find((a) => a.id !== memberId);
    if (!fallback) return;
    const target = assignees.find((a) => a.id === memberId);

    setPendingDelete({
      title: "Remover membro",
      description: target
        ? `Tem certeza que deseja remover "${target.name}" da equipe? As tarefas atribuídas serão transferidas para ${fallback.name}.`
        : "Tem certeza que deseja remover este membro da equipe?",
      confirmLabel: "Remover membro",
      onConfirm: () => {
        setTasks((current) =>
          current.map((t) =>
            t.assigneeId === memberId ||
            t.reviewerId === memberId ||
            t.qaId === memberId
              ? {
                  ...t,
                  assigneeId:
                    t.assigneeId === memberId ? fallback.id : t.assigneeId,
                  reviewerId:
                    t.reviewerId === memberId ? undefined : t.reviewerId,
                  qaId: t.qaId === memberId ? undefined : t.qaId,
                }
              : t,
          ),
        );
        setAssignees((current) => current.filter((a) => a.id !== memberId));
        if (assigneeFilter === memberId) setAssigneeFilter("all");
        if (currentUserId === memberId) setCurrentUserId(fallback.id);
        showSystemNotice(
          "Membro removido",
          target
            ? `"${target.name}" foi removido da equipe com sucesso.`
            : "Membro removido da equipe com sucesso.",
        );
      },
    });
  }

  function handleAddCycle(cycle: Cycle) {
    setCycles((curr) => [...curr, cycle]);
  }

  function handleUpdateCycle(cycleId: string, patch: Partial<Cycle>) {
    setCycles((curr) =>
      curr.map((c) => {
        if (c.id === cycleId) return { ...c, ...patch };
        if (patch.status === "active" && c.status === "active") {
          return { ...c, status: "completed" };
        }
        return c;
      }),
    );
  }

  function handleSetActiveCycle(cycleId: string) {
    setCycles((curr) =>
      curr.map((c) => {
        if (c.id === cycleId) return { ...c, status: "active" };
        if (c.status === "active") return { ...c, status: "completed" };
        return c;
      }),
    );
  }

  function handleDeleteCycle(cycleId: string) {
    const target = cycles.find((c) => c.id === cycleId);
    setPendingDelete({
      title: "Excluir ciclo",
      description: target
        ? `Tem certeza que deseja excluir o ciclo "${target.name}"? As tarefas vinculadas ficarão sem ciclo.`
        : "Tem certeza que deseja excluir este ciclo?",
      confirmLabel: "Excluir ciclo",
      onConfirm: () => {
        setCycles((curr) => curr.filter((c) => c.id !== cycleId));
        setTasksByProject((prev) => {
          const next: Record<string, Task[]> = {};
          for (const [pid, list] of Object.entries(prev)) {
            next[pid] = list.map((t) =>
              t.cycleId === cycleId ? { ...t, cycleId: undefined } : t,
            );
          }
          return next;
        });
        if (cycleFilter === cycleId) setCycleFilter("all");
        showSystemNotice(
          "Ciclo excluído",
          target
            ? `O ciclo "${target.name}" foi excluído com sucesso.`
            : "O ciclo foi excluído com sucesso.",
        );
      },
    });
  }

  function handleExportBackup() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      projects,
      activeProjectId,
      columns,
      tasks,
      assignees,
      automations,
      githubConfig,
      namingConfig,
      refinementConfig,
      cycles,
      cyclesEnabled,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `kroma-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleImportBackup(rawJson: string): {
    ok: boolean;
    message: string;
  } {
    try {
      const data = JSON.parse(rawJson) as Record<string, unknown>;
      if (!data || typeof data !== "object") {
        return { ok: false, message: "Arquivo JSON inválido." };
      }
      if (!Array.isArray(data.columns) || !Array.isArray(data.tasks)) {
        return {
          ok: false,
          message:
            "Backup incompatível: faltam colunas ou tarefas no arquivo.",
        };
      }

      if (Array.isArray(data.projects) && data.projects.length > 0) {
        setProjects(data.projects as ProjectInfo[]);
      }
      if (typeof data.activeProjectId === "string") {
        setActiveProjectId(data.activeProjectId);
      }
      if (data.columns.length > 0) {
        setColumns(data.columns as ColumnDef[]);
      }
      setTasks(data.tasks as Task[]);
      if (Array.isArray(data.assignees) && data.assignees.length > 0) {
        setAssignees(data.assignees as Assignee[]);
      }
      if (Array.isArray(data.automations)) {
        setAutomations(data.automations as AutomationRule[]);
      }
      if (data.githubConfig && typeof data.githubConfig === "object") {
        setGithubConfig({
          ...INITIAL_GITHUB_CONFIG,
          ...(data.githubConfig as Partial<GitHubConfig>),
        });
      }
      if (data.namingConfig && typeof data.namingConfig === "object") {
        setNamingConfig({
          ...INITIAL_NAMING_CONFIG,
          ...(data.namingConfig as Partial<NamingConfig>),
        });
      }
      if (data.refinementConfig && typeof data.refinementConfig === "object") {
        setRefinementConfig({
          ...INITIAL_REFINEMENT_CONFIG,
          ...(data.refinementConfig as Partial<RefinementConfig>),
        });
      }
      if (Array.isArray(data.cycles)) {
        setCycles(data.cycles as Cycle[]);
      }
      if (typeof data.cyclesEnabled === "boolean") {
        setCyclesEnabled(data.cyclesEnabled);
      }
      clearAllFilters();
      return { ok: true, message: "Backup importado com sucesso!" };
    } catch {
      return {
        ok: false,
        message: "Não foi possível ler o arquivo JSON selecionado.",
      };
    }
  }

  function handleResetSession() {
    setPendingDelete({
      title: `Limpar conteúdo de ${activeProject.name}?`,
      description: `Esta ação apagará todas as tarefas, ciclos e configurações do projeto "${activeProject.name}", deixando-o em branco. O projeto em si não será excluído.`,
      confirmLabel: "Limpar projeto",
      onConfirm: () => {
        setTasksByProject((prev) => ({
          ...prev,
          [activeProject.id]: [],
        }));
        setRefinementConfig(INITIAL_REFINEMENT_CONFIG);
        setCycles(INITIAL_CYCLES);
        setCyclesEnabled(true);
        setColumns(COLUMNS);
        setAutomations(INITIAL_AUTOMATIONS);
        setGithubConfig(INITIAL_GITHUB_CONFIG);
        setNamingConfig(INITIAL_NAMING_CONFIG);
        setWebhookLogs(INITIAL_WEBHOOK_LOGS);
        clearAllFilters();
        setGateNotice({
          title: "Projeto restaurado",
          message: `O conteúdo de "${activeProject.name}" foi limpo com sucesso.`,
        });
      },
    });
  }

  function handleApplyNamingToExisting() {
    setTasks((current) => renumberTasksWithConfig(current, namingConfig));
  }

  const navItems: {
    id: NavView;
    label: string;
    icon: typeof KanbanIcon;
  }[] = [
    { id: "kanban", label: "Quadro Kanban", icon: KanbanIcon },
    { id: "list", label: "Visão em Lista", icon: ListIcon },
    { id: "backlog", label: "Backlog", icon: BacklogIcon },
    { id: "metrics", label: "Métricas", icon: BarChartIcon },
    { id: "automations", label: "Automações & GitHub", icon: GitBranchIcon },
    {
      id: "settings",
      label: "Configurações do Projeto",
      icon: SlidersIcon,
    },
  ];

  const showFilterBar =
    activeView === "kanban" ||
    activeView === "list" ||
    activeView === "backlog";

  const devColumnId =
    automations.find((r) => r.triggerType === "branch_created")?.targetColumn ??
    columns.find((c) => c.id === "in_progress")?.id ??
    columns[2]?.id;

  function handleLogout() {
    setUserMenuOpen(false);
    setSelectedTaskId(null);
    setScreen("login");
    try {
      window.localStorage.setItem(AUTH_KEY, "logged_out");
    } catch {
      // ignore
    }
  }

  function handleLogin(userId: string) {
    setCurrentUserId(userId);
    setScreen("selector");
    try {
      window.localStorage.setItem(AUTH_KEY, "logged_in");
    } catch {
      // ignore
    }
  }

  if (screen === "login") {
    return (
      <LoginScreen
        assignees={assignees}
        lastUserId={currentUser.id}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onLogin={handleLogin}
        onLoginSuperAdmin={() => setScreen("superadmin")}
      />
    );
  }

  if (screen === "superadmin") {
    return (
      <SaasBackoffice
        tenants={tenants}
        plans={saasPlans}
        theme={theme}
        onToggleTheme={() =>
          setTheme((t) => (t === "dark" ? "light" : "dark"))
        }
        onUpdateTenant={(tenantId, patch) =>
          setTenants((curr) =>
            curr.map((t) => (t.id === tenantId ? { ...t, ...patch } : t)),
          )
        }
        onUpdatePlan={(planId, patch) =>
          setSaasPlans((curr) =>
            curr.map((p) => (p.id === planId ? { ...p, ...patch } : p)),
          )
        }
        onExitBackoffice={() => setScreen("login")}
      />
    );
  }

  if (screen === "profile") {
    return (
      <>
        <UserProfilePage
          user={currentUser}
          projects={projects}
          theme={theme}
          onToggleTheme={() =>
            setTheme((t) => (t === "dark" ? "light" : "dark"))
          }
          onBack={() => setScreen(previousScreen)}
          onSave={(patch) => {
            handleUpdateAssignee(currentUser.id, patch);
            showSystemNotice(
              "Perfil atualizado",
              "Suas informações e foto de perfil foram salvas.",
            );
          }}
        />
        {gateNotice && (
          <div
            className={`gate-toast${gateNotice.tone === "success" ? " gate-toast-success" : ""}`}
            role="alert"
          >
            <div className="gate-toast-content">
              <strong>{gateNotice.title}</strong>
              <p>{gateNotice.message}</p>
            </div>
            <div className="gate-toast-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setGateNotice(null)}
                aria-label="Fechar aviso"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (screen === "selector") {
    const visibleProjects = currentUser.isAdmin
      ? projects
      : projects.filter((p) => (currentUser.projectIds ?? []).includes(p.id));
    return (
      <>
        <ProjectSelectorScreen
          projects={visibleProjects.length > 0 ? visibleProjects : projects}
          taskCountsByProject={taskCountsByProject}
          assignees={assignees}
          currentUser={currentUser}
          theme={theme}
          onToggleTheme={() =>
            setTheme((t) => (t === "dark" ? "light" : "dark"))
          }
          onSelectUser={(userId) => setCurrentUserId(userId)}
          onLogout={handleLogout}
          onSelectProject={(projectId) => switchActiveProject(projectId, true)}
          onCreateProject={handleCreateProject}
          onUpdateProject={handleUpdateProjectById}
          onDeleteProject={handleDeleteProject}
        />
        {pendingDelete && (
          <ConfirmDeleteModal
            pending={pendingDelete}
            onClose={() => setPendingDelete(null)}
          />
        )}
        {gateNotice && (
          <div
            className={`gate-toast${gateNotice.tone === "success" ? " gate-toast-success" : ""}`}
            role="alert"
          >
            <div className="gate-toast-content">
              <strong>{gateNotice.title}</strong>
              <p>{gateNotice.message}</p>
            </div>
            <div className="gate-toast-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setGateNotice(null)}
                aria-label="Fechar aviso"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className={`kroma-shell${sidebarCollapsed ? " sidebar-is-collapsed" : ""}`}
    >
      {/* Left Sidebar */}
      <aside className="kroma-sidebar">
        <div className="sidebar-brand-bar">
          <a
            href="/"
            className="sidebar-brand"
            title="Voltar para seleção de projetos"
            onClick={(e) => {
              e.preventDefault();
              setScreen("selector");
            }}
          >
            <span className="brand-square">
              <BrandLogoIcon size={16} />
            </span>
            {!sidebarCollapsed && <span className="brand-name">KROMA</span>}
          </a>
        </div>

        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={() => setSidebarCollapsed((v) => !v)}
          title={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
          aria-label={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
        >
          {sidebarCollapsed ? (
            <ChevronsRightIcon size={13} />
          ) : (
            <ChevronsLeftIcon size={13} />
          )}
        </button>

        <div className="sidebar-project-wrap">
          <div className="project-switcher project-switcher-static">
            <span
              className="project-badge"
              style={
                activeProject.accentGradient
                  ? {
                      background: activeProject.accentGradient,
                      color: "#ffffff",
                      borderColor: "transparent",
                    }
                  : undefined
              }
            >
              {activeProject.shortCode}
            </span>
            {!sidebarCollapsed && (
              <span className="project-meta">
                <span className="project-name">{activeProject.name}</span>
                <span className="project-category">
                  {activeProject.category}
                </span>
              </span>
            )}
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Navegação do projeto">
          {!sidebarCollapsed && (
            <div className="sidebar-section-label">PROJETO</div>
          )}
          <ul className="sidebar-nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar-nav-item${isActive ? " is-active" : ""}`}
                    onClick={() => setActiveView(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <Icon size={15} className="sidebar-nav-icon" />
                    {!sidebarCollapsed && (
                      <>
                        <span className="sidebar-nav-label">{item.label}</span>
                        {isActive && <span className="sidebar-active-dot" />}
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {currentUser.isAdmin && (
            <>
              {!sidebarCollapsed && (
                <div
                  className="sidebar-section-label"
                  style={{ marginTop: 14 }}
                >
                  ADMINISTRAÇÃO
                </div>
              )}
              <ul className="sidebar-nav-list">
                <li>
                  <button
                    type="button"
                    className={`sidebar-nav-item${activeView === "admin" ? " is-active" : ""}`}
                    onClick={() => setActiveView("admin")}
                    title={sidebarCollapsed ? "Painel Admin" : undefined}
                  >
                    <UserCircleIcon size={15} className="sidebar-nav-icon" />
                    {!sidebarCollapsed && (
                      <>
                        <span className="sidebar-nav-label">Painel Admin</span>
                        {activeView === "admin" && (
                          <span className="sidebar-active-dot" />
                        )}
                      </>
                    )}
                  </button>
                </li>
              </ul>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="theme-toggle-btn sidebar-back-projects-btn"
            onClick={() => setScreen("selector")}
            title="Voltar para seleção de projetos"
          >
            <ArrowLeftIcon size={15} />
            {!sidebarCollapsed && <span>Todos os projetos</span>}
          </button>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            title={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
          >
            {theme === "dark" ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            {!sidebarCollapsed && (
              <span>{theme === "dark" ? "Tema claro" : "Tema escuro"}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="kroma-main">
        {/* Top Header */}
        <header className="kroma-topbar">
          <div className="topbar-actions">
            <div className="topbar-notif-wrap" ref={notifRef}>
              <button
                type="button"
                className={`topbar-notif-btn${notifOpen ? " is-open" : ""}`}
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                title="Notificações"
                aria-label="Notificações"
                aria-expanded={notifOpen}
              >
                <BellIcon size={15} />
                {unreadNotifCount > 0 && (
                  <span className="notif-badge">{unreadNotifCount}</span>
                )}
              </button>

              {notifOpen && (
                <div className="notif-dropdown" role="dialog" aria-label="Notificações">
                  <div className="notif-dropdown-head">
                    <div className="notif-head-title">
                      <strong>Notificações</strong>
                      {unreadNotifCount > 0 && (
                        <span className="notif-head-count">
                          {unreadNotifCount}
                        </span>
                      )}
                    </div>
                    {unreadNotifCount > 0 && (
                      <button
                        type="button"
                        className="notif-mark-all-btn"
                        onClick={() =>
                          setNotifications((curr) =>
                            curr.map((n) => ({ ...n, read: true })),
                          )
                        }
                      >
                        Marcar todas como lidas
                      </button>
                    )}
                  </div>

                  <div className="notif-tabs">
                    <button
                      type="button"
                      className={`notif-tab${notifFilter === "all" ? " is-active" : ""}`}
                      onClick={() => setNotifFilter("all")}
                    >
                      Todas
                    </button>
                    <button
                      type="button"
                      className={`notif-tab${notifFilter === "unread" ? " is-active" : ""}`}
                      onClick={() => setNotifFilter("unread")}
                    >
                      Não lidas ({unreadNotifCount})
                    </button>
                  </div>

                  <div className="notif-list">
                    {notifications
                      .filter((n) =>
                        notifFilter === "unread" ? !n.read : true,
                      )
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`notif-item${item.read ? "" : " is-unread"}`}
                          onClick={() => {
                            setNotifications((curr) =>
                              curr.map((n) =>
                                n.id === item.id ? { ...n, read: true } : n,
                              ),
                            );
                            if (item.taskId) {
                              setSelectedTaskId(item.taskId);
                            }
                            setNotifOpen(false);
                          }}
                        >
                          <span
                            className={`notif-kind-icon notif-kind-${item.kind}`}
                          >
                            {item.kind === "pr" ? (
                              <GitBranchIcon size={13} />
                            ) : item.kind === "merged" ? (
                              <GithubIcon size={13} />
                            ) : (
                              <BellIcon size={13} />
                            )}
                          </span>
                          <div className="notif-item-body">
                            <div className="notif-item-top">
                              <strong>{item.title}</strong>
                              <span>{item.time}</span>
                            </div>
                            <p>{item.body}</p>
                            {item.taskCode && (
                              <span className="notif-task-chip">
                                {item.taskCode}
                              </span>
                            )}
                          </div>
                          {!item.read && <span className="notif-unread-dot" />}
                        </button>
                      ))}
                    {notifications.filter((n) =>
                      notifFilter === "unread" ? !n.read : true,
                    ).length === 0 && (
                      <div className="notif-empty">
                        <strong>Tudo em dia</strong>
                        <span>Nenhuma notificação pendente por aqui.</span>
                      </div>
                    )}
                  </div>

                  {notifications.some((n) => n.read) && (
                    <div className="notif-dropdown-foot">
                      <button
                        type="button"
                        className="notif-clear-btn"
                        onClick={() =>
                          setNotifications((curr) =>
                            curr.filter((n) => !n.read),
                          )
                        }
                      >
                        Limpar lidas
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="github-status-pill"
              onClick={() => setActiveView("automations")}
              title="Ver automações e webhook do GitHub"
            >
              <GithubIcon size={14} className="github-pill-icon" />
              {githubConfig.connected ? (
                <>
                  <span className="github-repo-name">{githubConfig.repo}</span>
                  <span
                    className={`webhook-dot${
                      githubConfig.webhookActive ? "" : " webhook-dot-paused"
                    }`}
                  />
                  <span
                    className={`webhook-label${
                      githubConfig.webhookActive ? "" : " webhook-label-paused"
                    }`}
                  >
                    {githubConfig.webhookActive
                      ? "Webhook ativo"
                      : "Webhook pausado"}
                  </span>
                </>
              ) : (
                <>
                  <span className="webhook-dot webhook-dot-paused" />
                  <span className="webhook-label webhook-label-paused">
                    GitHub desconectado
                  </span>
                </>
              )}
            </button>

            <div className="topbar-user-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="topbar-user-pill"
                onClick={() => setUserMenuOpen((v) => !v)}
                title="Trocar usuário logado na sessão"
                aria-expanded={userMenuOpen}
              >
                <UserAvatar user={currentUser} />
                <span className="topbar-user-name">{currentUser.name}</span>
                {currentUser.githubUsername && (
                  <span className="topbar-user-handle">
                    @{currentUser.githubUsername}
                  </span>
                )}
                <ChevronDownIcon size={13} className="control-icon" />
              </button>

              {userMenuOpen && (
                <div className="topbar-user-dropdown">
                  <div className="user-switcher-title">Usuário ativo</div>
                  {assignees.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      className={`project-dropdown-item${
                        member.id === currentUser.id ? " is-selected" : ""
                      }`}
                      onClick={() => {
                        setCurrentUserId(member.id);
                        if (!member.isAdmin && activeView === "admin") {
                          setActiveView("kanban");
                        }
                        setUserMenuOpen(false);
                      }}
                    >
                      <UserAvatar user={member} />
                      <span className="project-meta">
                        <span className="project-name">{member.name}</span>
                        <span className="project-category">
                          {member.isRepoCollaborator
                            ? "Colaborador GitHub"
                            : "Sem push no repo"}
                        </span>
                      </span>
                    </button>
                  ))}
                  <div className="col-menu-divider" />
                  <button
                    type="button"
                    className="col-menu-item"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setPreviousScreen("workspace");
                      setScreen("profile");
                    }}
                  >
                    <UserCircleIcon size={13} />
                    <span>Meu Perfil</span>
                  </button>
                  <button
                    type="button"
                    className="col-menu-item col-menu-danger"
                    onClick={handleLogout}
                  >
                    <LogOutIcon size={13} />
                    <span>Sair da conta</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Filter Bar */}
        {showFilterBar && (
          <div className="kroma-filterbar">
            <div className="filter-controls">
              <label className="search-input-wrap">
                <SearchIcon size={14} className="control-icon" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tarefas..."
                  aria-label="Buscar tarefas"
                />
              </label>

              <label className="select-pill">
                <FilterBarsIcon size={13} className="control-icon" />
                <select
                  aria-label="Filtrar por tipo"
                  value={typeFilter}
                  onChange={(e) =>
                    setTypeFilter(e.target.value as "all" | TaskType)
                  }
                >
                  <option value="all">Todos os tipos</option>
                  {taskTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={13} className="select-caret" />
              </label>

              <label className="select-pill">
                <SignalIcon size={13} className="control-icon" />
                <select
                  aria-label="Filtrar por prioridade"
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as "all" | Priority)
                  }
                >
                  <option value="all">Todas prioridades</option>
                  {priorities.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={13} className="select-caret" />
              </label>

              <label className="select-pill">
                <UserCircleIcon size={14} className="control-icon" />
                <select
                  aria-label="Filtrar por responsável"
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                >
                  <option value="all">Todos responsáveis</option>
                  {assignees.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={13} className="select-caret" />
              </label>

              {cyclesEnabled && cycles.length > 0 && (
                <label className="select-pill">
                  <RepeatIcon size={13} className="control-icon" />
                  <select
                    aria-label="Filtrar por ciclo"
                    value={cycleFilter}
                    onChange={(e) => setCycleFilter(e.target.value)}
                  >
                    <option value="all">Todos os ciclos</option>
                    {cycles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.status === "active" ? " (Ativo)" : ""}
                      </option>
                    ))}
                    <option value="none">Sem ciclo</option>
                  </select>
                  <ChevronDownIcon size={13} className="select-caret" />
                </label>
              )}

              <button
                type="button"
                role="switch"
                aria-checked={onlyWithPr}
                className={`pr-filter-pill${onlyWithPr ? " is-active" : ""}`}
                onClick={() => setOnlyWithPr((v) => !v)}
              >
                <span
                  className={`mini-switch${onlyWithPr ? " mini-switch-on" : ""}`}
                >
                  <span className="mini-switch-thumb" />
                </span>
                <span>Apenas com PR</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="clear-filters-btn"
                  onClick={clearAllFilters}
                >
                  <CloseIcon size={12} />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Active View Content */}
        <main className="kroma-workspace">
          {activeView === "kanban" && (
            <div className="kanban-view">
              <div className="board-subheader">
                <div>
                  <h1>Fluxo de trabalho</h1>
                  <p>
                    Arraste cards para reordenar ou mover entre colunas, clique
                    para ver detalhes ou personalize as etapas.
                  </p>
                </div>
                <div className="board-subheader-right">
                  <button
                    type="button"
                    className="density-toggle-btn"
                    onClick={() => setImportMdOpen(true)}
                    title="Importar tarefas a partir de um arquivo .md"
                  >
                    <UploadIcon size={13} />
                    <span>Importar .md</span>
                  </button>
                  <button
                    type="button"
                    className={`density-toggle-btn${compactMode ? " is-active" : ""}`}
                    onClick={() => setCompactMode((v) => !v)}
                    title={
                      compactMode
                        ? "Voltar para visualização padrão"
                        : "Ativar visualização compacta"
                    }
                    aria-pressed={compactMode}
                  >
                    <RowsCompactIcon size={13} />
                    <span>Compacto</span>
                  </button>
                  <button
                    type="button"
                    className="add-column-pill-btn"
                    onClick={() => setNewColumnModalOpen(true)}
                  >
                    <PlusIcon size={13} />
                    <span>Nova coluna</span>
                  </button>
                  <span className="task-counter-pill">
                    {filteredTasks.length} de {tasks.length} tarefas
                  </span>
                </div>
              </div>

              <div
                className="kanban-columns-grid"
                style={{
                  gridTemplateColumns: `repeat(${columns.length}, minmax(220px, 1fr))`,
                }}
              >
                {columns.map((column, colIndex) => {
                  const colTasks = filteredTasks.filter(
                    (task) => task.columnId === column.id,
                  );
                  const totalInColumn = tasks.filter(
                    (task) => task.columnId === column.id,
                  ).length;
                  const isOverWip = Boolean(
                    column.wipLimit && totalInColumn > column.wipLimit,
                  );
                  const isTaskDropCol =
                    draggedTaskId !== null &&
                    taskDropTarget?.columnId === column.id;
                  const isColDropTarget =
                    draggedColId !== null &&
                    draggedColId !== column.id &&
                    dragOverColId === column.id;
                  const isEditing = editingColId === column.id;
                  const isMenuOpen = openColMenuId === column.id;
                  const isQuickAdding = quickAddColId === column.id;

                  return (
                    <section
                      key={column.id}
                      className={`kanban-col${isTaskDropCol ? " is-drop-target" : ""}${
                        isColDropTarget ? " is-col-drop-target" : ""
                      }${draggedColId === column.id ? " is-col-dragging" : ""}${
                        isOverWip ? " kanban-col-over-wip" : ""
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (draggedColId) {
                          if (dragOverColId !== column.id) {
                            setDragOverColId(column.id);
                          }
                          return;
                        }
                        if (draggedTaskId) {
                          if (
                            !taskDropTarget ||
                            taskDropTarget.columnId !== column.id ||
                            taskDropTarget.targetTaskId !== null
                          ) {
                            setTaskDropTarget({
                              columnId: column.id,
                              targetTaskId: null,
                              placement: "after",
                            });
                          }
                        }
                      }}
                      onDragLeave={(e) => {
                        if (
                          !e.currentTarget.contains(e.relatedTarget as Node)
                        ) {
                          if (draggedColId) {
                            setDragOverColId((curr) =>
                              curr === column.id ? null : curr,
                            );
                          }
                          if (draggedTaskId) {
                            setTaskDropTarget((curr) =>
                              curr?.columnId === column.id ? null : curr,
                            );
                          }
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedColId =
                          e.dataTransfer.getData("application/x-kroma-column") ||
                          draggedColId;
                        if (droppedColId && !draggedTaskId) {
                          reorderColumns(droppedColId, column.id);
                          setDraggedColId(null);
                          setDragOverColId(null);
                          return;
                        }

                        const taskId =
                          e.dataTransfer.getData("application/x-kroma-task") ||
                          e.dataTransfer.getData("text/plain") ||
                          draggedTaskId;
                        if (taskId) {
                          const target =
                            taskDropTarget?.columnId === column.id
                              ? taskDropTarget
                              : {
                                  columnId: column.id,
                                  targetTaskId: null,
                                  placement: "after" as const,
                                };
                          reorderTask(
                            taskId,
                            column.id,
                            target.targetTaskId,
                            target.placement,
                          );
                        }
                        setDraggedTaskId(null);
                        setTaskDropTarget(null);
                      }}
                    >
                      <header
                        className="kanban-col-header"
                        draggable={!isEditing}
                        onDragStart={(e) => {
                          if (isEditing) return;
                          e.dataTransfer.setData(
                            "application/x-kroma-column",
                            column.id,
                          );
                          e.dataTransfer.effectAllowed = "move";
                          setDraggedColId(column.id);
                          setOpenColMenuId(null);
                        }}
                        onDragEnd={() => {
                          setDraggedColId(null);
                          setDragOverColId(null);
                        }}
                      >
                        <div className="col-header-left">
                          <span
                            className="col-drag-handle"
                            title="Arraste para reordenar coluna"
                          >
                            <GripVerticalIcon size={12} />
                          </span>
                          <span
                            className="col-dot"
                            style={{ background: column.dotColor }}
                          />
                          {isEditing ? (
                            <input
                              ref={editInputRef}
                              type="text"
                              className="col-title-input"
                              value={editingColTitle}
                              onChange={(e) =>
                                setEditingColTitle(e.target.value)
                              }
                              onBlur={commitColumnRename}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  commitColumnRename();
                                } else if (e.key === "Escape") {
                                  setEditingColId(null);
                                  setEditingColTitle("");
                                }
                              }}
                              aria-label="Renomear coluna"
                            />
                          ) : (
                            <h2
                              className="col-title-editable"
                              onDoubleClick={() => startRenamingColumn(column)}
                              title="Clique duplo para renomear"
                            >
                              {column.title}
                            </h2>
                          )}
                          <span
                            className={`col-count${isOverWip ? " col-count-over-wip" : ""}`}
                            title={
                              column.wipLimit
                                ? isOverWip
                                  ? `Limite WIP excedido (${totalInColumn}/${column.wipLimit})`
                                  : `Limite WIP: ${totalInColumn} de ${column.wipLimit}`
                                : undefined
                            }
                          >
                            {column.wipLimit
                              ? `${colTasks.length}/${column.wipLimit}`
                              : colTasks.length}
                          </span>
                        </div>

                        <div className="col-header-actions">
                          <button
                            type="button"
                            className="col-add-icon"
                            onClick={() => setNewTaskColumn(column.id)}
                            aria-label={`Adicionar tarefa em ${column.title}`}
                            title={`Nova tarefa detalhada em ${column.title}`}
                          >
                            <PlusIcon size={14} />
                          </button>

                          <div
                            className="col-menu-wrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className={`col-add-icon${isMenuOpen ? " is-active" : ""}`}
                              onClick={() =>
                                setOpenColMenuId((curr) =>
                                  curr === column.id ? null : column.id,
                                )
                              }
                              aria-label={`Opções da coluna ${column.title}`}
                              title="Opções da coluna"
                              aria-expanded={isMenuOpen}
                            >
                              <MoreHorizontalIcon size={14} />
                            </button>

                            {isMenuOpen && (
                              <div className="col-menu-popover" role="menu">
                                <button
                                  type="button"
                                  className="col-menu-item"
                                  onClick={() => startRenamingColumn(column)}
                                >
                                  <EditIcon size={13} />
                                  <span>Renomear coluna</span>
                                </button>

                                <div className="col-menu-colors">
                                  <span className="col-menu-colors-label">
                                    Cor do indicador
                                  </span>
                                  <div className="color-swatches">
                                    {COLUMN_COLORS.map((swatch) => (
                                      <button
                                        key={swatch.value}
                                        type="button"
                                        className={`color-swatch${
                                          column.dotColor === swatch.value
                                            ? " is-selected"
                                            : ""
                                        }`}
                                        style={{ background: swatch.value }}
                                        title={swatch.label}
                                        aria-label={`Cor ${swatch.label}`}
                                        onClick={() =>
                                          updateColumnColor(
                                            column.id,
                                            swatch.value,
                                          )
                                        }
                                      />
                                    ))}
                                  </div>
                                </div>

                                <div className="col-menu-divider" />

                                <div className="col-menu-wip">
                                  <div className="col-menu-wip-top">
                                    <span className="col-menu-colors-label">
                                      Limite WIP
                                    </span>
                                    {column.wipLimit && (
                                      <button
                                        type="button"
                                        className="wip-clear-link"
                                        onClick={() =>
                                          updateColumnWipLimit(
                                            column.id,
                                            undefined,
                                          )
                                        }
                                      >
                                        Remover
                                      </button>
                                    )}
                                  </div>
                                  <div className="wip-stepper">
                                    <button
                                      type="button"
                                      className="wip-step-btn"
                                      disabled={!column.wipLimit}
                                      onClick={() =>
                                        updateColumnWipLimit(
                                          column.id,
                                          column.wipLimit
                                            ? column.wipLimit - 1
                                            : undefined,
                                        )
                                      }
                                      aria-label="Diminuir limite WIP"
                                    >
                                      −
                                    </button>
                                    <span className="wip-step-value">
                                      {column.wipLimit
                                        ? `Máx. ${column.wipLimit}`
                                        : "Sem limite"}
                                    </span>
                                    <button
                                      type="button"
                                      className="wip-step-btn"
                                      onClick={() =>
                                        updateColumnWipLimit(
                                          column.id,
                                          (column.wipLimit ?? 0) + 1,
                                        )
                                      }
                                      aria-label="Aumentar limite WIP"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                <div className="col-menu-divider" />

                                <button
                                  type="button"
                                  className="col-menu-item"
                                  disabled={colIndex === 0}
                                  onClick={() =>
                                    moveColumnByOffset(column.id, -1)
                                  }
                                >
                                  <ArrowLeftIcon size={13} />
                                  <span>Mover para esquerda</span>
                                </button>

                                <button
                                  type="button"
                                  className="col-menu-item"
                                  disabled={colIndex === columns.length - 1}
                                  onClick={() =>
                                    moveColumnByOffset(column.id, 1)
                                  }
                                >
                                  <ArrowRightIcon size={13} />
                                  <span>Mover para direita</span>
                                </button>

                                <div className="col-menu-divider" />

                                <button
                                  type="button"
                                  className="col-menu-item col-menu-danger"
                                  disabled={columns.length <= 1}
                                  title={
                                    columns.length <= 1
                                      ? "O quadro precisa de pelo menos 1 coluna"
                                      : "Excluir coluna"
                                  }
                                  onClick={() => {
                                    setOpenColMenuId(null);
                                    setPendingDeleteCol(column);
                                  }}
                                >
                                  <TrashIcon size={13} />
                                  <span>Excluir coluna</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </header>

                      <div className="kanban-col-cards">
                        {colTasks.map((task) => {
                          const showBefore =
                            draggedTaskId !== null &&
                            draggedTaskId !== task.id &&
                            taskDropTarget?.columnId === column.id &&
                            taskDropTarget.targetTaskId === task.id &&
                            taskDropTarget.placement === "before";

                          const showAfter =
                            draggedTaskId !== null &&
                            draggedTaskId !== task.id &&
                            taskDropTarget?.columnId === column.id &&
                            taskDropTarget.targetTaskId === task.id &&
                            taskDropTarget.placement === "after";

                          return (
                            <Fragment key={task.id}>
                              {showBefore && (
                                <div className="drop-indicator-line" />
                              )}
                              <TaskCard
                                task={task}
                                assignee={assigneesById.get(task.assigneeId)}
                                reviewer={
                                  task.reviewerId
                                    ? assigneesById.get(task.reviewerId)
                                    : undefined
                                }
                                qa={
                                  task.qaId
                                    ? assigneesById.get(task.qaId)
                                    : undefined
                                }
                                testSummary={
                                  task.columnId === TEST_COLUMN_ID
                                    ? summarizeTests(
                                        task,
                                        tasks,
                                        columns[columns.length - 1]?.id,
                                      )
                                    : null
                                }
                                taskTypes={taskTypes}
                                priorities={priorities}
                                childTasks={
                                  childTasksByParentId.get(task.id) ?? []
                                }
                                columns={columns}
                                onToggleChildDone={handleToggleChildDone}
                                onToggleLegacyChecklist={(parentId, itemId) =>
                                  setTasks((curr) =>
                                    curr.map((item) =>
                                      item.id === parentId
                                        ? {
                                            ...item,
                                            checklist: item.checklist.map((c) =>
                                              c.id === itemId
                                                ? { ...c, done: !c.done }
                                                : c,
                                            ),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                onSelectChild={(child) =>
                                  setSelectedTaskId(child.id)
                                }
                                compact={compactMode}
                                showCommit={column.id === devColumnId}
                                isDragging={draggedTaskId === task.id}
                                onDragStart={setDraggedTaskId}
                                onDragEnd={() => {
                                  setDraggedTaskId(null);
                                  setTaskDropTarget(null);
                                }}
                                onDragOverCard={(e, targetId, placement) => {
                                  if (!draggedTaskId) return;
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.dataTransfer.dropEffect = "move";
                                  if (
                                    taskDropTarget?.columnId !== column.id ||
                                    taskDropTarget.targetTaskId !== targetId ||
                                    taskDropTarget.placement !== placement
                                  ) {
                                    setTaskDropTarget({
                                      columnId: column.id,
                                      targetTaskId: targetId,
                                      placement,
                                    });
                                  }
                                }}
                                onSelect={(t) => setSelectedTaskId(t.id)}
                              />
                              {showAfter && (
                                <div className="drop-indicator-line" />
                              )}
                            </Fragment>
                          );
                        })}

                        {draggedTaskId !== null &&
                          taskDropTarget?.columnId === column.id &&
                          taskDropTarget.targetTaskId === null && (
                            <div className="drop-indicator-line" />
                          )}

                        {colTasks.length === 0 && !isQuickAdding && (
                          <div className="col-empty-state">
                            {hasActiveFilters && totalInColumn > 0 ? (
                              <>
                                <span>
                                  Nenhuma tarefa corresponde aos filtros.
                                </span>
                                <button
                                  type="button"
                                  className="empty-clear-link"
                                  onClick={clearAllFilters}
                                >
                                  Limpar filtros
                                </button>
                              </>
                            ) : (
                              <span>Arraste uma tarefa para cá</span>
                            )}
                          </div>
                        )}
                      </div>

                      {isQuickAdding ? (
                        <form
                          className="quick-add-card"
                          onSubmit={(e) => handleQuickAddSubmit(e, column.id)}
                        >
                          <input
                            ref={quickAddInputRef}
                            type="text"
                            className="quick-add-input"
                            value={quickAddTitle}
                            onChange={(e) => setQuickAddTitle(e.target.value)}
                            placeholder="Título da tarefa..."
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                setQuickAddColId(null);
                                setQuickAddTitle("");
                              }
                            }}
                          />
                          <div className="quick-add-actions">
                            <button
                              type="submit"
                              className="primary-btn quick-add-submit"
                            >
                              Adicionar
                            </button>
                            <button
                              type="button"
                              className="icon-btn quick-add-cancel"
                              onClick={() => {
                                setQuickAddColId(null);
                                setQuickAddTitle("");
                              }}
                              aria-label="Cancelar"
                            >
                              <CloseIcon size={14} />
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className="col-footer-add"
                          onClick={() => {
                            setQuickAddColId(column.id);
                            setQuickAddTitle("");
                          }}
                        >
                          <PlusIcon size={13} />
                          <span>Adicionar tarefa</span>
                        </button>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === "list" && (
            <ListView
              columns={columns}
              assignees={assignees}
              taskTypes={taskTypes}
              priorities={priorities}
              tasks={filteredTasks}
              assigneesById={assigneesById}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
              onPatchTask={handlePatchTask}
              onBulkPatchTasks={handleBulkPatchTasks}
              onBulkDeleteTasks={handleBulkDeleteTasks}
              onOpenNewTask={(col) => setNewTaskColumn(col)}
            />
          )}

          {activeView === "backlog" && (
            <BacklogView
              columns={columns}
              assignees={assignees}
              cycles={cycles}
              cyclesEnabled={cyclesEnabled}
              taskTypes={taskTypes}
              priorities={priorities}
              taskSizes={taskSizes}
              refinementConfig={refinementConfig}
              tasks={filteredTasks}
              assigneesById={assigneesById}
              nextCode={nextTaskCode}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
              onPatchTask={handlePatchTask}
              onReorderTask={reorderTask}
              onCreateTask={handleCreateTask}
              onOpenNewTask={(col) => setNewTaskColumn(col)}
            />
          )}

          {activeView === "metrics" && (
            <MetricsView
              columns={columns}
              tasks={tasks}
              assignees={assignees}
              cycles={cycles}
              cyclesEnabled={cyclesEnabled}
              taskTypes={taskTypes}
              priorities={priorities}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
            />
          )}

          {activeView === "automations" && (
            <AutomationsView
              githubConfig={githubConfig}
              namingConfig={namingConfig}
              nextTaskCode={nextTaskCode}
              columns={columns}
              rules={automations}
              logs={webhookLogs}
              onUpdateGithubConfig={(patch) => {
                setGithubConfig((curr) => ({ ...curr, ...patch }));
                if (patch.repo || typeof patch.webhookActive === "boolean") {
                  handleUpdateActiveProject({
                    ...(patch.repo ? { repo: patch.repo } : {}),
                    ...(typeof patch.webhookActive === "boolean"
                      ? { webhookActive: patch.webhookActive }
                      : {}),
                  });
                }
              }}
              onUpdateNamingConfig={(patch) => {
                setNamingConfig((curr) => ({ ...curr, ...patch }));
                if (patch.prefix) {
                  handleUpdateActiveProject({
                    prefix: sanitizePrefix(patch.prefix),
                  });
                }
              }}
              onApplyNamingToExisting={handleApplyNamingToExisting}
              onToggleRule={(ruleId) =>
                setAutomations((curr) =>
                  curr.map((rule) =>
                    rule.id === ruleId
                      ? { ...rule, enabled: !rule.enabled }
                      : rule,
                  ),
                )
              }
              onChangeRuleTarget={(ruleId, targetColumn) =>
                setAutomations((curr) =>
                  curr.map((rule) =>
                    rule.id === ruleId ? { ...rule, targetColumn } : rule,
                  ),
                )
              }
              onAddRule={(rule) => setAutomations((curr) => [...curr, rule])}
              onDeleteRule={(ruleId) => {
                const target = automations.find((r) => r.id === ruleId);
                setPendingDelete({
                  title: "Excluir regra de automação",
                  description: target
                    ? `Tem certeza que deseja excluir a regra "${target.trigger}"?`
                    : "Tem certeza que deseja excluir esta regra de automação?",
                  confirmLabel: "Excluir regra",
                  onConfirm: () => {
                    setAutomations((curr) =>
                      curr.filter((r) => r.id !== ruleId),
                    );
                    showSystemNotice(
                      "Regra excluída",
                      target
                        ? `A regra "${target.trigger}" foi excluída com sucesso.`
                        : "A regra de automação foi excluída com sucesso.",
                    );
                  },
                });
              }}
              onClearLogs={() => setWebhookLogs([])}
              onSelectTaskById={(id) => setSelectedTaskId(id)}
            />
          )}

          {activeView === "settings" && (
            <SettingsView
              project={activeProject}
              prefix={sanitizePrefix(namingConfig.prefix)}
              repo={githubConfig.repo}
              repoConnected={githubConfig.connected}
              assignees={assignees}
              tasks={tasks}
              refinementConfig={refinementConfig}
              cycles={cycles}
              cyclesEnabled={cyclesEnabled}
              taskTypes={taskTypes}
              priorities={priorities}
              taskSizes={taskSizes}
              onAddTaskType={(item) => setTaskTypes((curr) => [...curr, item])}
              onUpdateTaskType={(id, patch) =>
                setTaskTypes((curr) =>
                  curr.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                )
              }
              onDeleteTaskType={(id) => {
                if (taskTypes.length <= 1) return;
                const target = taskTypes.find((t) => t.id === id);
                const remaining = taskTypes.filter((t) => t.id !== id);
                const fallback = remaining[0];
                setPendingDelete({
                  title: "Excluir tipo de demanda",
                  description: target
                    ? `Tem certeza que deseja excluir o tipo "${target.label}"? Tarefas que usam este tipo serão migradas para "${fallback.label}".`
                    : "Tem certeza que deseja excluir este tipo de demanda?",
                  confirmLabel: "Excluir tipo",
                  onConfirm: () => {
                    setTaskTypes(remaining);
                    setTasks((curr) =>
                      curr.map((t) =>
                        t.type === id ? { ...t, type: fallback.id } : t,
                      ),
                    );
                    if (typeFilter === id) setTypeFilter("all");
                    showSystemNotice(
                      "Tipo excluído",
                      target
                        ? `O tipo "${target.label}" foi excluído com sucesso.`
                        : "Tipo de demanda excluído com sucesso.",
                    );
                  },
                });
              }}
              onAddPriority={(item) => setPriorities((curr) => [...curr, item])}
              onUpdatePriority={(id, patch) =>
                setPriorities((curr) =>
                  curr.map((p) => (p.id === id ? { ...p, ...patch } : p)),
                )
              }
              onDeletePriority={(id) => {
                if (priorities.length <= 1) return;
                const target = priorities.find((p) => p.id === id);
                const remaining = priorities.filter((p) => p.id !== id);
                const fallback = remaining[0];
                setPendingDelete({
                  title: "Excluir prioridade",
                  description: target
                    ? `Tem certeza que deseja excluir a prioridade "${target.label}"? Tarefas com esta prioridade serão migradas para "${fallback.label}".`
                    : "Tem certeza que deseja excluir esta prioridade?",
                  confirmLabel: "Excluir prioridade",
                  onConfirm: () => {
                    setPriorities(remaining);
                    setTasks((curr) =>
                      curr.map((t) =>
                        t.priority === id ? { ...t, priority: fallback.id } : t,
                      ),
                    );
                    if (priorityFilter === id) setPriorityFilter("all");
                    showSystemNotice(
                      "Prioridade excluída",
                      target
                        ? `A prioridade "${target.label}" foi excluída com sucesso.`
                        : "Prioridade excluída com sucesso.",
                    );
                  },
                });
              }}
              onAddTaskSize={(item) => setTaskSizes((curr) => [...curr, item])}
              onUpdateTaskSize={(id, patch) =>
                setTaskSizes((curr) =>
                  curr.map((s) => (s.id === id ? { ...s, ...patch } : s)),
                )
              }
              onDeleteTaskSize={(id) => {
                const target = taskSizes.find((s) => s.id === id);
                setPendingDelete({
                  title: "Excluir estimativa",
                  description: target
                    ? `Tem certeza que deseja excluir a estimativa "${target.label}" (${target.id})? Tarefas com este tamanho ficarão sem estimativa.`
                    : "Tem certeza que deseja excluir esta estimativa?",
                  confirmLabel: "Excluir estimativa",
                  onConfirm: () => {
                    setTaskSizes((curr) => curr.filter((s) => s.id !== id));
                    setTasks((curr) =>
                      curr.map((t) =>
                        t.size === id ? { ...t, size: undefined } : t,
                      ),
                    );
                    showSystemNotice(
                      "Estimativa excluída",
                      target
                        ? `A estimativa "${target.label}" foi excluída com sucesso.`
                        : "Estimativa excluída com sucesso.",
                    );
                  },
                });
              }}
              onUpdateProject={handleUpdateActiveProject}
              onAddAssignee={handleAddAssignee}
              onUpdateAssignee={handleUpdateAssignee}
              onRemoveAssignee={handleRemoveAssignee}
              onUpdateRefinement={(patch) =>
                setRefinementConfig((curr) => ({ ...curr, ...patch }))
              }
              onToggleCyclesEnabled={() => setCyclesEnabled((v) => !v)}
              onAddCycle={handleAddCycle}
              onUpdateCycle={handleUpdateCycle}
              onSetActiveCycle={handleSetActiveCycle}
              onDeleteCycle={handleDeleteCycle}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetSession={handleResetSession}
              onNavigateAutomations={() => setActiveView("automations")}
            />
          )}

          {activeView === "admin" && currentUser.isAdmin && (
            <AdminPanel
              projects={projects}
              tasksByProject={tasksByProject}
              assignees={assignees}
              currentUser={currentUser}
              auditLogs={auditLogs}
              onOpenProject={(projectId) => {
                switchActiveProject(projectId, true);
                setActiveView("kanban");
              }}
              onCreateProject={(proj) => {
                handleCreateProject(proj);
                logAdminAction(
                  "Criou novo projeto",
                  `${proj.name} (${proj.prefix})`,
                  "project",
                );
              }}
              onUpdateProject={(projectId, patch) => {
                handleUpdateProjectById(projectId, patch);
                const target = projects.find((p) => p.id === projectId);
                logAdminAction(
                  typeof patch.webhookActive === "boolean"
                    ? patch.webhookActive
                      ? "Ativou webhook do projeto"
                      : "Pausou webhook do projeto"
                    : "Atualizou projeto",
                  target?.name ?? projectId,
                  typeof patch.webhookActive === "boolean"
                    ? "integration"
                    : "project",
                );
              }}
              onDeleteProject={(projectId) => {
                const target = projects.find((p) => p.id === projectId);
                handleDeleteProject(projectId);
                if (target) {
                  logAdminAction(
                    "Solicitou exclusão de projeto",
                    target.name,
                    "project",
                  );
                }
              }}
              onAddUser={(member) => {
                handleAddAssignee(member);
                logAdminAction("Cadastrou usuário", member.name, "user");
              }}
              onUpdateUser={(memberId, patch) => {
                handleUpdateAssignee(memberId, patch);
                const target = assignees.find((a) => a.id === memberId);
                logAdminAction(
                  "Atualizou permissões de usuário",
                  target?.name ?? memberId,
                  "user",
                );
              }}
              onRemoveUser={handleRemoveAssignee}
              onClearAuditLogs={() => setAuditLogs([])}
            />
          )}
        </main>
      </div>

      {/* Centered 2-Column Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          allTasks={tasks}
          columns={columns}
          assignees={assignees}
          cycles={cycles}
          cyclesEnabled={cyclesEnabled}
          taskTypes={taskTypes}
          priorities={priorities}
          taskSizes={taskSizes}
          currentUser={currentUser}
          automations={automations}
          namingConfig={namingConfig}
          refinementConfig={refinementConfig}
          repo={githubConfig.repo}
          repoConnected={githubConfig.connected}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={handleUpdateTask}
          onDelete={handleDeleteTask}
          onSelectTask={(id) => setSelectedTaskId(id)}
          onCreateSubtask={handleCreateSubtask}
          onToggleChildDone={handleToggleChildDone}
          onChangeChildColumn={(childId, nextColId) =>
            handlePatchTask(childId, { columnId: nextColId })
          }
          onChangeChildAssignee={(childId, assigneeId) =>
            handlePatchTask(childId, { assigneeId })
          }
          onCreateBugFromTest={handleCreateBugFromTest}
        />
      )}

      {/* New Task Modal */}
      {newTaskColumn && (
        <NewTaskModal
          columns={columns}
          assignees={assignees}
          cycles={cycles}
          cyclesEnabled={cyclesEnabled}
          taskTypes={taskTypes}
          priorities={priorities}
          taskSizes={taskSizes}
          defaultColumn={newTaskColumn}
          nextCode={nextTaskCode}
          namingConfig={namingConfig}
          onClose={() => setNewTaskColumn(null)}
          onCreate={handleCreateTask}
        />
      )}

      {/* Import Markdown Modal */}
      {importMdOpen && (
        <ImportMdModal
          columns={columns}
          assignees={assignees}
          cycles={cycles}
          cyclesEnabled={cyclesEnabled}
          taskTypes={taskTypes}
          priorities={priorities}
          taskSizes={taskSizes}
          currentUser={currentUser}
          onClose={() => setImportMdOpen(false)}
          onConfirm={handleImportMarkdown}
        />
      )}

      {/* Delete Column Modal */}
      {pendingDeleteCol && (
        <DeleteColumnModal
          column={pendingDeleteCol}
          otherColumns={columns.filter((c) => c.id !== pendingDeleteCol.id)}
          taskCount={
            tasks.filter((t) => t.columnId === pendingDeleteCol.id).length
          }
          onClose={() => setPendingDeleteCol(null)}
          onConfirm={confirmDeleteColumn}
        />
      )}

      {/* New Column Modal */}
      {newColumnModalOpen && (
        <div
          className="overlay-backdrop overlay-center"
          onClick={() => setNewColumnModalOpen(false)}
        >
          <div
            className="modal-card modal-card-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Nova coluna"
          >
            <div className="modal-header">
              <div>
                <h2>Nova coluna</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setNewColumnModalOpen(false)}
                aria-label="Fechar"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleCreateColumn}>
              <label className="drawer-field">
                <span>Nome da etapa</span>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newColumnTitle}
                  onChange={(e) => setNewColumnTitle(e.target.value)}
                  placeholder="Ex: QA / Homologação, Aguardando Deploy..."
                />
              </label>

              <div className="drawer-field">
                <span>Cor do indicador</span>
                <div className="color-swatches color-swatches-lg">
                  {COLUMN_COLORS.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      className={`color-swatch${
                        newColumnColor === swatch.value ? " is-selected" : ""
                      }`}
                      style={{ background: swatch.value }}
                      title={swatch.label}
                      aria-label={`Cor ${swatch.label}`}
                      onClick={() => setNewColumnColor(swatch.value)}
                    />
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setNewColumnModalOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  Criar coluna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generic Delete Confirmation Modal */}
      {pendingDelete && (
        <ConfirmDeleteModal
          pending={pendingDelete}
          onClose={() => setPendingDelete(null)}
        />
      )}

      {/* System / Refinement Gate Toast */}
      {gateNotice && (
        <div
          className={`gate-toast${gateNotice.tone === "success" ? " gate-toast-success" : ""}`}
          role="alert"
        >
          <div className="gate-toast-content">
            <strong>{gateNotice.title}</strong>
            <p>{gateNotice.message}</p>
          </div>
          <div className="gate-toast-actions">
            {gateNotice.taskId && (
              <button
                type="button"
                className="gate-toast-btn"
                onClick={() => {
                  setSelectedTaskId(gateNotice.taskId!);
                  setGateNotice(null);
                }}
              >
                Refinar agora
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => setGateNotice(null)}
              aria-label="Fechar aviso"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
