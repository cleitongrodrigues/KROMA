import type {
  ColumnDef,
  ColumnId,
  Task,
  TestCase,
  TestCaseStatus,
} from "../types/kanban";

/** Id da raia de teste criada na etapa de papéis (Dev → Code review → Em Teste). */
export const TEST_COLUMN_ID = "qa";

export const TEST_STATUS_META: Record<
  TestCaseStatus,
  { label: string; tone: "success" | "danger" | "warning" | "neutral" }
> = {
  done: { label: "Concluído", tone: "success" },
  failed: { label: "Falhou", tone: "danger" },
  fixed: { label: "Corrigido", tone: "warning" },
  impeded: { label: "Impedido", tone: "warning" },
  pending: { label: "Pendente", tone: "neutral" },
};

export function getDoneColumnId(columns: ColumnDef[]): ColumnId | undefined {
  return columns[columns.length - 1]?.id;
}

/**
 * Status do caso a partir da última execução:
 * - sem execução → Pendente
 * - passou (com evidência) → Concluído
 * - falhou → Falhou; vira Corrigido sozinho quando o bug aberto chega na última raia
 * - impedido → Impedido
 */
export function getTestCaseStatus(
  testCase: TestCase,
  allTasks: Task[],
  doneColumnId?: ColumnId,
): TestCaseStatus {
  const last = testCase.executions[testCase.executions.length - 1];
  if (!last) return "pending";
  if (last.outcome === "pass") return "done";
  if (last.outcome === "impeded") return "impeded";
  if (last.bugTaskId && doneColumnId) {
    const bug = allTasks.find((t) => t.id === last.bugTaskId);
    if (bug && bug.columnId === doneColumnId) return "fixed";
  }
  return "failed";
}

export interface TestSummary {
  total: number;
  done: number;
  failed: number;
  fixed: number;
  impeded: number;
  pending: number;
}

export function summarizeTests(
  task: Task,
  allTasks: Task[],
  doneColumnId?: ColumnId,
): TestSummary {
  const summary: TestSummary = {
    total: 0,
    done: 0,
    failed: 0,
    fixed: 0,
    impeded: 0,
    pending: 0,
  };
  for (const testCase of task.testCases ?? []) {
    summary.total += 1;
    summary[getTestCaseStatus(testCase, allTasks, doneColumnId)] += 1;
  }
  return summary;
}

/** Regra da raia: só vai para a última raia com todos os casos de teste concluídos. */
export function checkTestGate(
  task: Task,
  targetColumnId: ColumnId,
  columns: ColumnDef[],
  allTasks: Task[],
): { allowed: true } | { allowed: false; message: string } {
  const doneColumnId = getDoneColumnId(columns);
  if (!doneColumnId || targetColumnId !== doneColumnId) return { allowed: true };
  if (task.columnId === doneColumnId) return { allowed: true };
  const s = summarizeTests(task, allTasks, doneColumnId);
  if (s.total === 0 || s.done === s.total) return { allowed: true };
  const parts: string[] = [];
  if (s.failed) parts.push(`${s.failed} falhou`);
  if (s.fixed) parts.push(`${s.fixed} aguarda reteste`);
  if (s.impeded) parts.push(`${s.impeded} impedido`);
  if (s.pending) parts.push(`${s.pending} pendente`);
  const doneTitle = columns[columns.length - 1]?.title ?? "Concluído";
  return {
    allowed: false,
    message: `${task.code} não pode ir para ${doneTitle}: casos de teste ${s.done}/${s.total} concluídos — ${parts.join(", ")}.`,
  };
}

/** CT-104-1, CT-104-2… a partir do código da demanda (TSK-104). */
export function nextTestCaseCode(task: Task): string {
  const num = task.code.split("-").pop() || task.code;
  const used = (task.testCases ?? [])
    .map((tc) => Number.parseInt(tc.code.split("-").pop() ?? "", 10))
    .filter((n) => !Number.isNaN(n));
  const next = used.length ? Math.max(...used) + 1 : 1;
  return `CT-${num}-${next}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
