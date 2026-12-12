import { useEffect, useMemo, useState } from "react";
import type {
  Assignee,
  ColumnDef,
  ColumnId,
  Priority,
  PriorityDef,
  Task,
  TaskTypeDef,
} from "../types/kanban";
import { PRIORITY_LABELS } from "../data/initial-data";
import {
  formatDueDateLabel,
  getDueDateSortValue,
  parseDueDateToIso,
} from "../utils/date";
import {
  CalendarIcon,
  CheckIcon,
  CheckSquareIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  GitBranchIcon,
  GitMergeIcon,
  GitPullRequestIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";
import { PrioritySignal, TaskTypeBadgeIcon } from "./task-card";

type GroupByOption = "status" | "priority" | "assignee" | "none";
type SortByOption = "manual" | "priority" | "dueDate" | "code" | "title";

const PRIORITY_ORDER: Priority[] = ["urgent", "high", "medium", "low"];
const PRIORITY_RANK: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};
const PRIORITY_COLORS: Record<Priority, string> = {
  urgent: "#ef4444",
  high: "#f59e0b",
  medium: "#3b82f6",
  low: "#717586",
};

interface ListGroup {
  key: string;
  title: string;
  dotColor?: string;
  initials?: string;
  columnIdForAdd?: ColumnId;
  tasks: Task[];
}

export interface BulkTaskPatch {
  columnId?: ColumnId;
  priority?: Priority;
  assigneeId?: string;
  dueDate?: string;
}

interface ListViewProps {
  columns: ColumnDef[];
  assignees: Assignee[];
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  tasks: Task[];
  assigneesById: Map<string, Assignee>;
  onSelectTask: (task: Task) => void;
  onPatchTask: (taskId: string, patch: Partial<Task>) => void;
  onBulkPatchTasks: (taskIds: string[], patch: BulkTaskPatch) => void;
  onBulkDeleteTasks: (taskIds: string[]) => void;
  onOpenNewTask: (columnId: ColumnId) => void;
}

export function ListView({
  columns,
  assignees,
  taskTypes,
  priorities,
  tasks,
  assigneesById,
  onSelectTask,
  onPatchTask,
  onBulkPatchTasks,
  onBulkDeleteTasks,
  onOpenNewTask,
}: ListViewProps) {
  const [groupBy, setGroupBy] = useState<GroupByOption>("status");
  const [sortBy, setSortBy] = useState<SortByOption>("manual");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Keep selectedIds pruned to currently visible tasks
  const visibleIdsKey = useMemo(
    () => tasks.map((t) => t.id).join(","),
    [tasks],
  );
  useEffect(() => {
    const visibleSet = new Set(tasks.map((t) => t.id));
    setSelectedIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (visibleSet.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [visibleIdsKey, tasks]);

  const sortedTasks = useMemo(() => {
    if (sortBy === "manual") return tasks;

    const dir = sortDir === "asc" ? 1 : -1;
    return [...tasks].sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "priority":
          cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
          break;
        case "dueDate":
          cmp =
            getDueDateSortValue(a.dueDate) - getDueDateSortValue(b.dueDate);
          break;
        case "code": {
          const numA = Number.parseInt(a.code.match(/\d+$/)?.[0] ?? "0", 10);
          const numB = Number.parseInt(b.code.match(/\d+$/)?.[0] ?? "0", 10);
          cmp = numA - numB || a.code.localeCompare(b.code);
          break;
        }
        case "title":
          cmp = a.title.localeCompare(b.title, "pt-BR");
          break;
      }
      return cmp * dir;
    });
  }, [tasks, sortBy, sortDir]);

  const groups: ListGroup[] = useMemo(() => {
    if (groupBy === "none") {
      return [
        {
          key: "all",
          title: "Todas as tarefas",
          columnIdForAdd: columns[0]?.id,
          tasks: sortedTasks,
        },
      ];
    }

    if (groupBy === "status") {
      return columns.map((col) => ({
        key: `status:${col.id}`,
        title: col.title,
        dotColor: col.dotColor,
        columnIdForAdd: col.id,
        tasks: sortedTasks.filter((t) => t.columnId === col.id),
      }));
    }

    if (groupBy === "priority") {
      return priorities.map((prio) => ({
        key: `priority:${prio.id}`,
        title: prio.label,
        dotColor: prio.color,
        tasks: sortedTasks.filter((t) => t.priority === prio.id),
      }));
    }

    return assignees.map((person) => ({
      key: `assignee:${person.id}`,
      title: person.name,
      initials: person.initials,
      tasks: sortedTasks.filter((t) => t.assigneeId === person.id),
    }));
  }, [groupBy, columns, assignees, priorities, sortedTasks]);

  const allCollapsed =
    groups.length > 0 && groups.every((g) => collapsedGroups[g.key]);

  function toggleAllGroups() {
    if (allCollapsed) {
      setCollapsedGroups({});
    } else {
      const next: Record<string, boolean> = {};
      for (const g of groups) next[g.key] = true;
      setCollapsedGroups(next);
    }
  }

  function toggleGroup(key: string) {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleTaskSelection(taskId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }

  function toggleGroupSelection(groupTasks: Task[]) {
    if (groupTasks.length === 0) return;
    const allSelected = groupTasks.every((t) => selectedIds.has(t.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const t of groupTasks) {
        if (allSelected) next.delete(t.id);
        else next.add(t.id);
      }
      return next;
    });
  }

  const selectedArray = Array.from(selectedIds);

  return (
    <div className="secondary-view-wrap">
      <div className="board-subheader list-view-subheader">
        <div>
          <h1>Visão em Lista</h1>
          <p>
            Agrupe, ordene, edite campos direto na linha ou atualize várias
            demandas em lote.
          </p>
        </div>

        <div className="list-toolbar">
          <label className="list-control-pill">
            <span className="list-control-label">Agrupar</span>
            <select
              aria-label="Agrupar tarefas por"
              value={groupBy}
              onChange={(e) => {
                setGroupBy(e.target.value as GroupByOption);
                setCollapsedGroups({});
              }}
            >
              <option value="status">Status</option>
              <option value="priority">Prioridade</option>
              <option value="assignee">Responsável</option>
              <option value="none">Sem agrupamento</option>
            </select>
            <ChevronDownIcon size={12} className="select-caret" />
          </label>

          <label className="list-control-pill">
            <span className="list-control-label">Ordenar</span>
            <select
              aria-label="Ordenar tarefas por"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortByOption)}
            >
              <option value="manual">Ordem do quadro</option>
              <option value="priority">Prioridade</option>
              <option value="dueDate">Data de entrega</option>
              <option value="code">Código</option>
              <option value="title">Título</option>
            </select>
            <ChevronDownIcon size={12} className="select-caret" />
          </label>

          {sortBy !== "manual" && (
            <button
              type="button"
              className="density-toggle-btn"
              onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
              title={
                sortDir === "asc"
                  ? "Ordem crescente (clique para inverter)"
                  : "Ordem decrescente (clique para inverter)"
              }
            >
              <span>{sortDir === "asc" ? "↑ Cresc." : "↓ Decresc."}</span>
            </button>
          )}

          {groupBy !== "none" && (
            <button
              type="button"
              className="density-toggle-btn"
              onClick={toggleAllGroups}
            >
              <span>{allCollapsed ? "Expandir todos" : "Recolher todos"}</span>
            </button>
          )}

          <span className="task-counter-pill">
            {tasks.length} {tasks.length === 1 ? "tarefa" : "tarefas"}
          </span>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedArray.length > 0 && (
        <div className="bulk-action-bar" role="region" aria-label="Ações em lote">
          <div className="bulk-bar-left">
            <span className="bulk-count-badge">{selectedArray.length}</span>
            <span className="bulk-label">
              {selectedArray.length === 1
                ? "tarefa selecionada"
                : "tarefas selecionadas"}
            </span>
          </div>

          <div className="bulk-bar-actions">
            <select
              className="inline-status-select"
              aria-label="Mover selecionadas para coluna"
              value=""
              onChange={(e) => {
                if (!e.target.value) return;
                onBulkPatchTasks(selectedArray, { columnId: e.target.value });
              }}
            >
              <option value="">Mover coluna...</option>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              className="inline-status-select"
              aria-label="Alterar prioridade das selecionadas"
              value=""
              onChange={(e) => {
                if (!e.target.value) return;
                onBulkPatchTasks(selectedArray, {
                  priority: e.target.value as Priority,
                });
              }}
            >
              <option value="">Prioridade...</option>
              {priorities.map((prio) => (
                <option key={prio.id} value={prio.id}>
                  {prio.label}
                </option>
              ))}
            </select>

            <select
              className="inline-status-select"
              aria-label="Alterar responsável das selecionadas"
              value=""
              onChange={(e) => {
                if (!e.target.value) return;
                onBulkPatchTasks(selectedArray, { assigneeId: e.target.value });
              }}
            >
              <option value="">Responsável...</option>
              {assignees.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>

            <label className="inline-date-pill bulk-date-pill" title="Definir data de entrega em lote">
              <CalendarIcon size={12} />
              <span>Entrega...</span>
              <input
                type="date"
                className="inline-date-native"
                aria-label="Definir data de entrega das selecionadas"
                value=""
                onClick={(e) => e.currentTarget.showPicker?.()}
                onChange={(e) => {
                  if (!e.target.value) return;
                  onBulkPatchTasks(selectedArray, {
                    dueDate: formatDueDateLabel(e.target.value),
                  });
                }}
              />
            </label>

            <button
              type="button"
              className="bulk-delete-btn"
              onClick={() => {
                onBulkDeleteTasks(selectedArray);
                setSelectedIds(new Set());
              }}
            >
              <TrashIcon size={13} />
              <span>Excluir</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              title="Limpar seleção"
              aria-label="Limpar seleção"
              onClick={() => setSelectedIds(new Set())}
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Groups / Table */}
      <div className="list-groups">
        {groups.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.key]);
          const allGroupSelected =
            group.tasks.length > 0 &&
            group.tasks.every((t) => selectedIds.has(t.id));
          const someGroupSelected =
            !allGroupSelected &&
            group.tasks.some((t) => selectedIds.has(t.id));

          return (
            <section className="list-group" key={group.key}>
              <header className="list-group-header">
                <div className="col-header-left">
                  <button
                    type="button"
                    className={`row-checkbox${
                      allGroupSelected
                        ? " is-checked"
                        : someGroupSelected
                          ? " is-partial"
                          : ""
                    }`}
                    disabled={group.tasks.length === 0}
                    onClick={() => toggleGroupSelection(group.tasks)}
                    aria-label={`Selecionar todas em ${group.title}`}
                    title={`Selecionar todas em ${group.title}`}
                  >
                    {allGroupSelected && <CheckIcon size={10} />}
                    {someGroupSelected && <span className="checkbox-dash" />}
                  </button>

                  {groupBy !== "none" && (
                    <button
                      type="button"
                      className="group-collapse-btn"
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={!isCollapsed}
                      aria-label={
                        isCollapsed
                          ? `Expandir ${group.title}`
                          : `Recolher ${group.title}`
                      }
                    >
                      {isCollapsed ? (
                        <ChevronRightIcon size={14} />
                      ) : (
                        <ChevronDownIcon size={14} />
                      )}
                    </button>
                  )}

                  {group.dotColor && (
                    <span
                      className="col-dot"
                      style={{ background: group.dotColor }}
                    />
                  )}
                  {group.initials && (
                    <span className="task-avatar">{group.initials}</span>
                  )}

                  <button
                    type="button"
                    className="group-title-btn"
                    onClick={() => groupBy !== "none" && toggleGroup(group.key)}
                  >
                    <h2>{group.title}</h2>
                  </button>
                  <span className="col-count">{group.tasks.length}</span>
                </div>

                {group.columnIdForAdd && (
                  <button
                    type="button"
                    className="col-add-icon"
                    onClick={() => onOpenNewTask(group.columnIdForAdd!)}
                    title={`Adicionar tarefa em ${group.title}`}
                  >
                    <PlusIcon size={14} />
                  </button>
                )}
              </header>

              {!isCollapsed && (
                <>
                  {group.tasks.length === 0 ? (
                    <div className="list-empty">
                      Nenhuma tarefa neste grupo.
                    </div>
                  ) : (
                    <div className="list-table">
                      <div className="list-table-head">
                        <span className="list-th-main">Tarefa</span>
                        <div className="list-th-meta">
                          <span className="list-col-date">Entrega</span>
                          <span className="list-col-priority">Prioridade</span>
                          <span className="list-col-status">Status</span>
                          <span className="list-col-assignee">Responsável</span>
                        </div>
                      </div>

                      {group.tasks.map((task) => {
                        const person = assigneesById.get(task.assigneeId);
                        const done = task.checklist.filter((c) => c.done).length;
                        const isSelected = selectedIds.has(task.id);
                        const isoDate = parseDueDateToIso(task.dueDate);

                        return (
                          <div
                            key={task.id}
                            className={`list-row${isSelected ? " list-row-selected" : ""}`}
                            onClick={() => onSelectTask(task)}
                          >
                            <div className="list-row-main">
                              <button
                                type="button"
                                className={`row-checkbox${isSelected ? " is-checked" : ""}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleTaskSelection(task.id);
                                }}
                                aria-label={`Selecionar ${task.code}`}
                              >
                                {isSelected && <CheckIcon size={10} />}
                              </button>

                              <TaskTypeBadgeIcon type={task.type} />
                              <span className="task-code">{task.code}</span>
                              <span className="list-row-title">
                                {task.title}
                              </span>

                              <span
                                className="task-meta-item list-check-pill"
                                title="Subtarefas concluídas"
                              >
                                <CheckSquareIcon size={11} />
                                {done}/{task.checklist.length}
                              </span>
                            </div>

                            <div
                              className="list-row-meta"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {/* Inline Due Date Editor */}
                              <label
                                className="inline-date-pill list-col-date"
                                title="Clique para alterar a data de entrega"
                              >
                                <CalendarIcon size={12} />
                                <span>{task.dueDate || "Sem data"}</span>
                                <input
                                  type="date"
                                  className="inline-date-native"
                                  aria-label={`Data de entrega de ${task.code}`}
                                  value={isoDate}
                                  onClick={(e) =>
                                    e.currentTarget.showPicker?.()
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    onPatchTask(task.id, {
                                      dueDate: val
                                        ? formatDueDateLabel(val)
                                        : "Sem data",
                                    });
                                  }}
                                />
                              </label>

                              {/* Inline Priority Editor */}
                              <div className="inline-priority-wrap list-col-priority">
                                <PrioritySignal
                                  priority={task.priority}
                                  priorities={priorities}
                                />
                                <select
                                  className="inline-compact-select"
                                  aria-label={`Prioridade de ${task.code}`}
                                  value={task.priority}
                                  onChange={(e) =>
                                    onPatchTask(task.id, {
                                      priority: e.target.value as Priority,
                                    })
                                  }
                                >
                                  {priorities.map((prio) => (
                                    <option key={prio.id} value={prio.id}>
                                      {prio.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Inline Status Editor */}
                              <select
                                className="inline-status-select list-col-status"
                                aria-label={`Status de ${task.code}`}
                                value={task.columnId}
                                onChange={(e) =>
                                  onPatchTask(task.id, {
                                    columnId: e.target.value as ColumnId,
                                  })
                                }
                              >
                                {columns.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.title}
                                  </option>
                                ))}
                              </select>

                              {/* Inline Assignee Editor */}
                              <div className="inline-assignee-wrap list-col-assignee">
                                {person && (
                                  <span
                                    className="task-avatar"
                                    title={person.name}
                                  >
                                    {person.initials}
                                  </span>
                                )}
                                <select
                                  className="inline-compact-select"
                                  aria-label={`Responsável de ${task.code}`}
                                  value={task.assigneeId}
                                  onChange={(e) =>
                                    onPatchTask(task.id, {
                                      assigneeId: e.target.value,
                                    })
                                  }
                                >
                                  {assignees.map((a) => (
                                    <option key={a.id} value={a.id}>
                                      {a.name.split(" ")[0]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
