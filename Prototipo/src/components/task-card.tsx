import { useState } from "react";
import type {
  Assignee,
  ColumnDef,
  Priority,
  PriorityDef,
  Task,
  TaskType,
  TaskTypeDef,
} from "../types/kanban";
import { PRIORITY_LABELS, TASK_TYPE_LABELS } from "../data/initial-data";
import {
  AlertTriangleIcon,
  BugTypeIcon,
  CalendarIcon,
  CheckIcon,
  CheckSquareIcon,
  FeatureTypeIcon,
  ImprovementTypeIcon,
  MessageSquareIcon,
  RefactorTypeIcon,
  FlaskIcon,
} from "./icons";
import { UserAvatar } from "./user-avatar";
import type { TestSummary } from "../utils/testing";

export function TaskTypeBadgeIcon({
  type,
  taskTypes,
}: {
  type: TaskType;
  taskTypes?: TaskTypeDef[];
}) {
  const def = taskTypes?.find((t) => t.id === type);
  const title = def?.label ?? TASK_TYPE_LABELS[type] ?? type;

  switch (type) {
    case "feature":
      return (
        <span
          className="type-icon type-feature"
          style={def ? { color: def.color } : undefined}
          title={title}
        >
          <FeatureTypeIcon size={13} />
        </span>
      );
    case "bug":
      return (
        <span
          className="type-icon type-bug"
          style={def ? { color: def.color } : undefined}
          title={title}
        >
          <BugTypeIcon size={13} />
        </span>
      );
    case "improvement":
      return (
        <span
          className="type-icon type-improvement"
          style={def ? { color: def.color } : undefined}
          title={title}
        >
          <ImprovementTypeIcon size={13} />
        </span>
      );
    case "refactor":
      return (
        <span
          className="type-icon type-refactor"
          style={def ? { color: def.color } : undefined}
          title={title}
        >
          <RefactorTypeIcon size={13} />
        </span>
      );
    default:
      return (
        <span
          className="type-icon"
          style={{ color: def?.color ?? "#8b5cf6" }}
          title={title}
        >
          <span
            className="column-dot"
            style={{ backgroundColor: def?.color ?? "#8b5cf6" }}
          />
        </span>
      );
  }
}

export function PrioritySignal({
  priority,
  priorities,
}: {
  priority: Priority;
  priorities?: PriorityDef[];
}) {
  const def = priorities?.find((p) => p.id === priority);
  const fallbackLevels: Record<string, { bars: number; color: string }> = {
    urgent: { bars: 4, color: "#ef4444" },
    high: { bars: 3, color: "#f59e0b" },
    medium: { bars: 2, color: "#3b82f6" },
    low: { bars: 1, color: "#717586" },
  };
  const fallback = fallbackLevels[priority] ?? { bars: 2, color: "#717586" };
  const bars = Math.max(1, Math.min(4, def?.level ?? fallback.bars));
  const color = def?.color ?? fallback.color;
  const label = def?.label ?? PRIORITY_LABELS[priority] ?? priority;
  const heights = [4, 7, 10, 13];

  return (
    <span
      className="priority-signal"
      title={`Prioridade: ${label}`}
      aria-label={`Prioridade ${label}`}
    >
      {heights.map((height, idx) => (
        <span
          key={height}
          className={`priority-bar ${idx < bars ? "" : "priority-bar-off"}`}
          style={{
            height,
            backgroundColor: idx < bars ? color : undefined,
          }}
        />
      ))}
    </span>
  );
}

interface TaskCardProps {
  task: Task;
  /** Dev */
  assignee?: Assignee;
  /** Code review (antes do QA) */
  reviewer?: Assignee;
  /** QA (depois do code review) */
  qa?: Assignee;
  /** Progresso dos casos de teste — só enviado quando o card está na raia de teste. */
  testSummary?: TestSummary | null;
  taskTypes?: TaskTypeDef[];
  priorities?: PriorityDef[];
  childTasks?: Task[];
  columns?: ColumnDef[];
  onToggleChildDone?: (childId: string) => void;
  onToggleLegacyChecklist?: (parentId: string, itemId: string) => void;
  onSelectChild?: (child: Task) => void;
  compact?: boolean;
  showCommit?: boolean;
  isDragging?: boolean;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDragOverCard: (
    e: React.DragEvent<HTMLElement>,
    taskId: string,
    placement: "before" | "after",
  ) => void;
  onSelect: (task: Task) => void;
}

export function TaskCard({
  task,
  assignee,
  reviewer,
  qa,
  testSummary,
  taskTypes,
  priorities,
  childTasks = [],
  columns,
  onToggleChildDone,
  onToggleLegacyChecklist,
  onSelectChild,
  compact = false,
  isDragging,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onSelect,
}: TaskCardProps) {
  const [subtasksExpanded, setSubtasksExpanded] = useState(false);

  const doneColId = columns?.[columns.length - 1]?.id ?? "done";
  const doneCount =
    task.checklist.filter((item) => item.done).length +
    childTasks.filter((c) => c.columnId === doneColId).length;
  const totalCount = task.checklist.length + childTasks.length;

  // Ordem do fluxo: quem desenvolve → quem revisa o código → quem testa.
  const roleSlots = [
    { key: "dev", label: "Dev", user: assignee },
    { key: "review", label: "Review", user: reviewer },
    { key: "qa", label: "QA", user: qa },
  ];

  return (
    <article
      className={`task-card${compact ? " task-card-compact" : ""}${
        isDragging ? " task-card-dragging" : ""
      }${task.blocked ? " task-card-blocked" : ""}`}
      draggable
      onDragStart={(e) => {
        e.stopPropagation();
        e.dataTransfer.setData("application/x-kroma-task", task.id);
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        const placement = e.clientY < midpoint ? "before" : "after";
        onDragOverCard(e, task.id, placement);
      }}
      onClick={() => onSelect(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(task);
        }
      }}
    >
      <div className="task-card-header">
        <div className="task-code-group">
          <TaskTypeBadgeIcon type={task.type} taskTypes={taskTypes} />
          <span className="task-code">{task.code}</span>
        </div>
        <PrioritySignal priority={task.priority} priorities={priorities} />
      </div>

      <h3 className="task-title">{task.title}</h3>

      {task.foundIn && (
        <span
          className="task-bug-origin"
          title={`Bug aberto a partir da falha em ${task.foundIn.caseCode}`}
        >
          Bug de <b>{task.foundIn.taskCode}</b> · falha em {task.foundIn.caseCode}
        </span>
      )}

      {task.blocked && (
        <div
          className="task-blocked-pill"
          title={
            task.blocked.note
              ? `Bloqueado (${task.blocked.reasonType === "dependency" ? "Dependência" : "Prioridade"}): ${task.blocked.note}`
              : `Bloqueado por ${task.blocked.reasonType === "dependency" ? "dependência" : "prioridade"}`
          }
        >
          <AlertTriangleIcon size={11} />
          <span>
            Bloqueado ·{" "}
            {task.blocked.reasonType === "dependency"
              ? "Dependência"
              : "Prioridade"}
          </span>
        </div>
      )}

      <div
        className={`task-roles${compact ? " is-compact" : ""}`}
        aria-label="Papéis: Dev, Code review e QA"
      >
        {roleSlots.map((slot) => {
          const label = slot.user
            ? `${slot.label}: ${slot.user.name}`
            : `${slot.label}: não definido`;
          return (
            <span
              key={slot.key}
              className={`task-role${slot.user ? "" : " is-empty"}`}
              title={label}
            >
              {slot.user ? (
                <UserAvatar
                  user={slot.user}
                  className="task-avatar task-role-avatar"
                  title={label}
                />
              ) : (
                <span className="task-avatar task-role-avatar is-empty" aria-hidden="true">
                  —
                </span>
              )}
              <span className="task-role-label">{slot.label}</span>
            </span>
          );
        })}
      </div>

      <div className="task-card-footer">
        <div className="task-meta-left">
          {totalCount > 0 ? (
            <button
              type="button"
              className={`task-meta-item card-subtasks-toggle${
                doneCount === totalCount ? " task-meta-complete" : ""
              }`}
              title={
                subtasksExpanded
                  ? "Recolher subtarefas"
                  : "Expandir subtarefas"
              }
              onClick={(e) => {
                e.stopPropagation();
                setSubtasksExpanded((v) => !v);
              }}
            >
              <CheckSquareIcon size={12} />
              <span>
                {doneCount}/{totalCount}
              </span>
              <span className="card-subtasks-caret">
                {subtasksExpanded ? "▴" : "▾"}
              </span>
            </button>
          ) : (
            <span className="task-meta-item">
              <CheckSquareIcon size={12} />
              <span>0/0</span>
            </span>
          )}
          {testSummary && (
            <span
              className={`task-meta-item task-tests-meta tests-${
                testSummary.total === 0
                  ? "warning"
                  : testSummary.failed
                    ? "danger"
                    : testSummary.fixed || testSummary.impeded
                      ? "warning"
                      : testSummary.done === testSummary.total
                        ? "success"
                        : "neutral"
              }`}
              title={
                testSummary.total === 0
                  ? "Sem casos de teste — o QA precisa criar"
                  : `Casos de teste: ${testSummary.done} concluídos, ${testSummary.failed} falharam, ${testSummary.fixed} a retestar, ${testSummary.impeded} impedidos, ${testSummary.pending} pendentes`
              }
            >
              <FlaskIcon size={12} />
              <span>
                {testSummary.total === 0
                  ? "0"
                  : `${testSummary.done}/${testSummary.total}`}
              </span>
            </span>
          )}
          {!compact && (
            <span className="task-meta-item">
              <CalendarIcon size={12} />
              <span>{task.dueDate}</span>
            </span>
          )}
          {(task.comments?.length ?? 0) > 0 && (
            <span
              className="task-meta-item"
              title={`${task.comments!.length} ${
                task.comments!.length === 1 ? "comentário" : "comentários"
              }`}
            >
              <MessageSquareIcon size={11} />
              <span>{task.comments!.length}</span>
            </span>
          )}
        </div>

      </div>

      {subtasksExpanded && totalCount > 0 && (
        <div
          className="card-subtasks-drawer"
          onClick={(e) => e.stopPropagation()}
        >
          {childTasks.map((child) => {
            const isChildDone = child.columnId === doneColId;
            const childCol = columns?.find((c) => c.id === child.columnId);
            return (
              <div
                key={child.id}
                className={`card-subtask-mini-row${isChildDone ? " is-done" : ""}`}
              >
                <button
                  type="button"
                  className="subtask-check-only"
                  title={
                    isChildDone
                      ? "Marcar como pendente"
                      : "Marcar como concluída"
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleChildDone?.(child.id);
                  }}
                >
                  <span className="checklist-box">
                    {isChildDone && <CheckIcon size={10} />}
                  </span>
                </button>
                {childCol && (
                  <span
                    className="col-dot"
                    style={{ background: childCol.dotColor }}
                    title={childCol.title}
                  />
                )}
                <button
                  type="button"
                  className="card-subtask-mini-title"
                  title={`${child.code} — ${child.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectChild?.(child);
                  }}
                >
                  {child.title}
                </button>
              </div>
            );
          })}

          {task.checklist.map((item) => (
            <div
              key={item.id}
              className={`card-subtask-mini-row${item.done ? " is-done" : ""}`}
            >
              <button
                type="button"
                className="subtask-check-only"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLegacyChecklist?.(task.id, item.id);
                }}
              >
                <span className="checklist-box">
                  {item.done && <CheckIcon size={10} />}
                </span>
              </button>
              <button
                type="button"
                className="card-subtask-mini-title"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(task);
                }}
              >
                {item.label}
              </button>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
