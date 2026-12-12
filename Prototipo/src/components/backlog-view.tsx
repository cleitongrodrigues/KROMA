import { Fragment, useMemo, useState } from "react";
import type {
  Assignee,
  ColumnDef,
  ColumnId,
  Cycle,
  Priority,
  PriorityDef,
  RefinementConfig,
  Task,
  TaskSize,
  TaskSizeDef,
  TaskType,
  TaskTypeDef,
} from "../types/kanban";
import {
  PRIORITY_LABELS,
  TASK_SIZES,
  TASK_TYPE_LABELS,
} from "../data/initial-data";
import { formatDueDateLabel, parseDueDateToIso } from "../utils/date";
import { evaluateReadiness } from "../utils/readiness";
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  GripVerticalIcon,
  PlusIcon,
} from "./icons";
import { PrioritySignal, TaskTypeBadgeIcon } from "./task-card";

const PRIORITY_ORDER: Priority[] = ["urgent", "high", "medium", "low"];

interface BacklogDropTarget {
  columnId: ColumnId;
  targetTaskId: string | null;
  placement: "before" | "after";
}

interface BacklogViewProps {
  columns: ColumnDef[];
  assignees: Assignee[];
  cycles: Cycle[];
  cyclesEnabled: boolean;
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  taskSizes: TaskSizeDef[];
  refinementConfig: RefinementConfig;
  tasks: Task[];
  assigneesById: Map<string, Assignee>;
  nextCode: string;
  onSelectTask: (task: Task) => void;
  onPatchTask: (taskId: string, patch: Partial<Task>) => void;
  onReorderTask: (
    taskId: string,
    targetColumnId: ColumnId,
    targetTaskId: string | null,
    placement: "before" | "after",
  ) => void;
  onCreateTask: (task: Task) => void;
  onOpenNewTask: (columnId: ColumnId) => void;
}

export function BacklogView({
  columns,
  assignees,
  cycles,
  cyclesEnabled,
  taskTypes,
  priorities,
  taskSizes,
  refinementConfig,
  tasks,
  assigneesById,
  nextCode,
  onSelectTask,
  onPatchTask,
  onReorderTask,
  onCreateTask,
  onOpenNewTask,
}: BacklogViewProps) {
  const triageCol = columns[0];
  const readyCol = columns[1];
  const devCol = columns[2];

  // Quick capture state
  const [captureTitle, setCaptureTitle] = useState("");
  const [captureType, setCaptureType] = useState<TaskType>("feature");
  const [capturePriority, setCapturePriority] = useState<Priority>("medium");
  const [captureSize, setCaptureSize] = useState<TaskSize | "">("");

  // Drag & drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<BacklogDropTarget | null>(null);

  const triageTasks = useMemo(
    () => (triageCol ? tasks.filter((t) => t.columnId === triageCol.id) : []),
    [tasks, triageCol],
  );

  const readyTasks = useMemo(
    () => (readyCol ? tasks.filter((t) => t.columnId === readyCol.id) : []),
    [tasks, readyCol],
  );

  const combinedTasks = useMemo(
    () => [...readyTasks, ...triageTasks],
    [readyTasks, triageTasks],
  );

  const stats = useMemo(() => {
    const bugs = combinedTasks.filter((t) => t.type === "bug").length;
    const highUrgency = combinedTasks.filter(
      (t) => t.priority === "urgent" || t.priority === "high",
    ).length;
    return {
      triageCount: triageTasks.length,
      readyCount: readyTasks.length,
      bugs,
      highUrgency,
    };
  }, [combinedTasks, triageTasks.length, readyTasks.length]);

  function handleQuickCapture(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = captureTitle.trim();
    if (!trimmed || !triageCol) return;

    const newTask: Task = {
      id: `${nextCode.toLowerCase()}-${Date.now()}`,
      code: nextCode,
      title: trimmed,
      description: "",
      type: captureType,
      priority: capturePriority,
      size: captureSize || undefined,
      columnId: triageCol.id,
      assigneeId: assignees[0]?.id ?? "mc",
      dueDate: "Sem data",
      checklist: [],
    };

    onCreateTask(newTask);
    setCaptureTitle("");
  }

  function renderSection(options: {
    column: ColumnDef;
    subtitle: string;
    sectionTasks: Task[];
    promoteTo?: ColumnDef;
    promoteLabel?: string;
    emptyText: string;
  }) {
    const {
      column,
      subtitle,
      sectionTasks,
      promoteTo,
      promoteLabel,
      emptyText,
    } = options;

    const isColDropHighlight =
      draggedTaskId !== null && dropTarget?.columnId === column.id;

    return (
      <section
        className={`list-group backlog-section${
          isColDropHighlight ? " backlog-section-drop" : ""
        }`}
        onDragOver={(e) => {
          if (!draggedTaskId) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (
            !dropTarget ||
            dropTarget.columnId !== column.id ||
            dropTarget.targetTaskId !== null
          ) {
            setDropTarget({
              columnId: column.id,
              targetTaskId: null,
              placement: "after",
            });
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setDropTarget((curr) => (curr?.columnId === column.id ? null : curr));
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          const taskId =
            e.dataTransfer.getData("application/x-kroma-backlog") ||
            draggedTaskId;
          if (taskId) {
            const target =
              dropTarget?.columnId === column.id
                ? dropTarget
                : {
                    columnId: column.id,
                    targetTaskId: null,
                    placement: "after" as const,
                  };
            onReorderTask(
              taskId,
              column.id,
              target.targetTaskId,
              target.placement,
            );
          }
          setDraggedTaskId(null);
          setDropTarget(null);
        }}
      >
        <header className="list-group-header backlog-section-header">
          <div className="col-header-left">
            <span
              className="col-dot"
              style={{ background: column.dotColor }}
            />
            <h2>{column.title}</h2>
            <span className="col-count">{sectionTasks.length}</span>
            <span className="backlog-section-sub">{subtitle}</span>
          </div>
          <button
            type="button"
            className="col-add-icon"
            onClick={() => onOpenNewTask(column.id)}
            title={`Nova tarefa detalhada em ${column.title}`}
          >
            <PlusIcon size={14} />
          </button>
        </header>

        {sectionTasks.length === 0 ? (
          <div className="list-empty">{emptyText}</div>
        ) : (
          <div className="list-table">
            {sectionTasks.map((task) => {
              const person = assigneesById.get(task.assigneeId);
              const readiness = evaluateReadiness(task, refinementConfig);
              const isoDate = parseDueDateToIso(task.dueDate);

              const showBefore =
                draggedTaskId !== null &&
                draggedTaskId !== task.id &&
                dropTarget?.columnId === column.id &&
                dropTarget.targetTaskId === task.id &&
                dropTarget.placement === "before";

              const showAfter =
                draggedTaskId !== null &&
                draggedTaskId !== task.id &&
                dropTarget?.columnId === column.id &&
                dropTarget.targetTaskId === task.id &&
                dropTarget.placement === "after";

              return (
                <Fragment key={task.id}>
                  {showBefore && <div className="drop-indicator-line" />}
                  <div
                    className={`list-row backlog-row${
                      draggedTaskId === task.id ? " task-card-dragging" : ""
                    }`}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        "application/x-kroma-backlog",
                        task.id,
                      );
                      e.dataTransfer.effectAllowed = "move";
                      setDraggedTaskId(task.id);
                    }}
                    onDragEnd={() => {
                      setDraggedTaskId(null);
                      setDropTarget(null);
                    }}
                    onDragOver={(e) => {
                      if (!draggedTaskId) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const placement =
                        e.clientY < rect.top + rect.height / 2
                          ? "before"
                          : "after";
                      if (
                        dropTarget?.columnId !== column.id ||
                        dropTarget.targetTaskId !== task.id ||
                        dropTarget.placement !== placement
                      ) {
                        setDropTarget({
                          columnId: column.id,
                          targetTaskId: task.id,
                          placement,
                        });
                      }
                    }}
                    onClick={() => onSelectTask(task)}
                  >
                    <div className="list-row-main">
                      <span
                        className="backlog-drag-handle"
                        title="Arraste para priorizar ou mover de seção"
                      >
                        <GripVerticalIcon size={13} />
                      </span>
                      <TaskTypeBadgeIcon type={task.type} />
                      <span className="task-code">{task.code}</span>
                      <span className="list-row-title">{task.title}</span>

                    </div>

                    <div
                      className="list-row-meta backlog-row-meta"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {/* Cycle / Sprint */}
                      {cyclesEnabled && cycles.length > 0 && (
                        <select
                          className="inline-status-select backlog-cycle-select"
                          aria-label={`Ciclo de ${task.code}`}
                          title="Vincular a um ciclo / sprint"
                          value={task.cycleId ?? ""}
                          onChange={(e) =>
                            onPatchTask(task.id, {
                              cycleId: e.target.value || undefined,
                            })
                          }
                        >
                          <option value="">Sem ciclo</option>
                          {cycles.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}

                      {/* Size / Estimate */}
                      <select
                        className="inline-status-select backlog-size-select"
                        aria-label={`Estimativa de ${task.code}`}
                        title="Estimativa (Tamanho)"
                        value={task.size ?? ""}
                        onChange={(e) =>
                          onPatchTask(task.id, {
                            size: (e.target.value || undefined) as
                              | TaskSize
                              | undefined,
                          })
                        }
                      >
                        <option value="">Tam.</option>
                        {taskSizes.map((sz) => (
                          <option key={sz.id} value={sz.id}>
                            {sz.id}
                          </option>
                        ))}
                      </select>

                      {/* Type */}
                      <select
                        className="inline-status-select backlog-type-select"
                        aria-label={`Tipo de ${task.code}`}
                        value={task.type}
                        onChange={(e) =>
                          onPatchTask(task.id, {
                            type: e.target.value as TaskType,
                          })
                        }
                      >
                        {taskTypes.map((type) => (
                          <option key={type.id} value={type.id}>
                            {type.label}
                          </option>
                        ))}
                      </select>

                      {/* Priority */}
                      <div className="inline-priority-wrap backlog-prio-wrap">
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

                      {/* Due Date */}
                      <label
                        className="inline-date-pill backlog-date-pill"
                        title="Clique para alterar a data de entrega"
                      >
                        <CalendarIcon size={12} />
                        <span>{task.dueDate || "Sem data"}</span>
                        <input
                          type="date"
                          className="inline-date-native"
                          aria-label={`Data de entrega de ${task.code}`}
                          value={isoDate}
                          onClick={(e) => e.currentTarget.showPicker?.()}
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

                      {/* Assignee */}
                      <div className="inline-assignee-wrap backlog-assignee-wrap">
                        {person && (
                          <span className="task-avatar" title={person.name}>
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

                      {/* Promote Action */}
                      {promoteTo && (
                        <button
                          type="button"
                          className={`promote-action-btn${
                            refinementConfig.enabled &&
                            column.id === triageCol?.id &&
                            !readiness.ready
                              ? " promote-action-locked"
                              : ""
                          }`}
                          onClick={() =>
                            onPatchTask(task.id, { columnId: promoteTo.id })
                          }
                          title={
                            refinementConfig.enabled &&
                            column.id === triageCol?.id &&
                            !readiness.ready
                              ? `Complete o refinamento para mover para ${promoteTo.title} (falta: ${readiness.missing.join(", ")})`
                              : `Mover para ${promoteTo.title}`
                          }
                        >
                          <span>{promoteLabel}</span>
                          <ArrowRightIcon size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  {showAfter && <div className="drop-indicator-line" />}
                </Fragment>
              );
            })}

            {draggedTaskId !== null &&
              dropTarget?.columnId === column.id &&
              dropTarget.targetTaskId === null && (
                <div className="drop-indicator-line" />
              )}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="secondary-view-wrap">
      <div className="board-subheader">
        <div>
          <h1>Backlog &amp; Planejamento</h1>
          <p>
            Capture demandas, refine escopo, priorize por arraste e promova para
            execução quando estiverem prontas.
          </p>
        </div>
        {triageCol && (
          <button
            type="button"
            className="secondary-btn"
            onClick={() => onOpenNewTask(triageCol.id)}
          >
            <PlusIcon size={14} />
            Nova demanda detalhada
          </button>
        )}
      </div>

      {/* Quick Summary Stats */}
      <div className="backlog-stats-grid">
        <div className="backlog-stat-card">
          <span className="backlog-stat-label">Em triagem</span>
          <strong className="backlog-stat-value">{stats.triageCount}</strong>
        </div>
        <div className="backlog-stat-card">
          <span className="backlog-stat-label">Prontas para iniciar</span>
          <strong className="backlog-stat-value backlog-stat-accent">
            {stats.readyCount}
          </strong>
        </div>
        <div className="backlog-stat-card">
          <span className="backlog-stat-label">Bugs pendentes</span>
          <strong className="backlog-stat-value backlog-stat-danger">
            {stats.bugs}
          </strong>
        </div>
        <div className="backlog-stat-card">
          <span className="backlog-stat-label">Críticas / Altas</span>
          <strong className="backlog-stat-value backlog-stat-warn">
            {stats.highUrgency}
          </strong>
        </div>
      </div>

      {/* Quick Capture Bar */}
      {triageCol && (
        <form className="backlog-capture-bar" onSubmit={handleQuickCapture}>
          <div className="capture-input-wrap">
            <PlusIcon size={14} className="control-icon" />
            <input
              type="text"
              value={captureTitle}
              onChange={(e) => setCaptureTitle(e.target.value)}
              placeholder={`Captura rápida (${nextCode}) — digite o título da demanda e pressione Enter...`}
              aria-label="Nova demanda rápida no backlog"
            />
          </div>

          <div className="capture-controls">
            <select
              className="inline-status-select"
              aria-label="Tipo da nova demanda"
              value={captureType}
              onChange={(e) => setCaptureType(e.target.value as TaskType)}
            >
              {taskTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              className="inline-status-select"
              aria-label="Prioridade da nova demanda"
              value={capturePriority}
              onChange={(e) => setCapturePriority(e.target.value as Priority)}
            >
              {priorities.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              className="inline-status-select"
              aria-label="Estimativa da nova demanda"
              value={captureSize}
              onChange={(e) => setCaptureSize(e.target.value as TaskSize | "")}
            >
              <option value="">Sem est.</option>
              {taskSizes.map((sz) => (
                <option key={sz.id} value={sz.id}>
                  {sz.label}
                </option>
              ))}
            </select>

            <button type="submit" className="primary-btn capture-submit-btn">
              Adicionar ao {triageCol.title}
            </button>
          </div>
        </form>
      )}

      {/* Two Clear Sections */}
      <div className="list-groups">
        {readyCol &&
          renderSection({
            column: readyCol,
            subtitle: "Fila refinada pronta para entrar em execução",
            sectionTasks: readyTasks,
            promoteTo: devCol,
            promoteLabel: devCol ? "Iniciar dev" : undefined,
            emptyText:
              "Nenhuma demanda pronta na fila. Arraste itens da triagem para cá ou promova uma tarefa.",
          })}

        {triageCol &&
          renderSection({
            column: triageCol,
            subtitle: "Demandas aguardando priorização e refinamento",
            sectionTasks: triageTasks,
            promoteTo: readyCol,
            promoteLabel: readyCol ? `Promover` : undefined,
            emptyText:
              "Backlog limpo! Use a barra acima para capturar novas demandas ou ideias.",
          })}
      </div>
    </div>
  );
}
