import type {
  ColumnDef,
  ColumnId,
  RefinementConfig,
  Task,
} from "../types/kanban";
import { INITIAL_REFINEMENT_CONFIG } from "../data/initial-data";
import { parseDueDateToIso } from "./date";

export interface ReadinessInfo {
  score: number;
  total: number;
  ready: boolean;
  missing: string[];
}

export function evaluateReadiness(
  task: Task,
  config: RefinementConfig = INITIAL_REFINEMENT_CONFIG,
  childCount = 0,
): ReadinessInfo {
  const missing: string[] = [];
  let total = 0;

  if (config.requireDescription) {
    total += 1;
    if (!task.description || task.description.trim().length < 20) {
      missing.push("descrição detalhada");
    }
  }
  if (config.requireChecklist) {
    total += 1;
    if (task.checklist.length + childCount === 0) {
      missing.push("subtarefas");
    }
  }
  if (config.requireDueDate) {
    total += 1;
    if (!parseDueDateToIso(task.dueDate)) {
      missing.push("data de entrega");
    }
  }
  if (config.requireSize) {
    total += 1;
    if (!task.size) {
      missing.push("estimativa");
    }
  }

  const score = total - missing.length;

  return {
    score,
    total,
    ready: missing.length === 0,
    missing,
  };
}

/**
 * Blocks promoting an unrefined task out of the initial Backlog column
 * (e.g. into "A Fazer" or further stages) until configured refinement criteria are met.
 */
export function checkRefinementGate(
  task: Task,
  targetColumnId: ColumnId,
  columns: ColumnDef[],
  config: RefinementConfig = INITIAL_REFINEMENT_CONFIG,
  childCount = 0,
):
  | { allowed: true }
  | { allowed: false; missing: string[]; targetTitle: string } {
  if (!config.enabled || task.parentId) return { allowed: true };

  const firstCol = columns[0];
  if (!firstCol) return { allowed: true };

  if (task.columnId !== firstCol.id || targetColumnId === firstCol.id) {
    return { allowed: true };
  }

  const readiness = evaluateReadiness(task, config, childCount);
  if (readiness.ready) {
    return { allowed: true };
  }

  const targetTitle =
    columns.find((c) => c.id === targetColumnId)?.title ?? "próxima etapa";

  return {
    allowed: false,
    missing: readiness.missing,
    targetTitle,
  };
}
