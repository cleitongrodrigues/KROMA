import { useMemo, useState } from "react";
import type {
  Assignee,
  ColumnDef,
  Cycle,
  PriorityDef,
  Task,
  TaskTypeDef,
} from "../types/kanban";
import { PRIORITY_LABELS, TASK_TYPE_LABELS } from "../data/initial-data";
import { formatDueDateLabel } from "../utils/date";
import {
  AlertTriangleIcon,
  ChevronDownIcon,
  GitMergeIcon,
  GitPullRequestIcon,
  RepeatIcon,
} from "./icons";
import { TaskTypeBadgeIcon } from "./task-card";

interface MetricsViewProps {
  columns: ColumnDef[];
  tasks: Task[];
  assignees: Assignee[];
  cycles: Cycle[];
  cyclesEnabled: boolean;
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  onSelectTask: (task: Task) => void;
}

export function MetricsView({
  columns,
  tasks,
  assignees,
  cycles,
  cyclesEnabled,
  taskTypes,
  priorities,
  onSelectTask,
}: MetricsViewProps) {
  const [selectedCycleScope, setSelectedCycleScope] = useState<string>("all");

  const scopedTasks = useMemo(() => {
    if (!cyclesEnabled || selectedCycleScope === "all") return tasks;
    if (selectedCycleScope === "none") {
      return tasks.filter((t) => !t.cycleId);
    }
    return tasks.filter((t) => t.cycleId === selectedCycleScope);
  }, [tasks, cyclesEnabled, selectedCycleScope]);

  const doneColId = columns[columns.length - 1]?.id;
  const firstColId = columns[0]?.id;

  const summary = useMemo(() => {
    const total = scopedTasks.length;
    const done = doneColId
      ? scopedTasks.filter((t) => t.columnId === doneColId).length
      : 0;
    const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;

    const inFlight = scopedTasks.filter(
      (t) => t.columnId !== doneColId && t.columnId !== firstColId,
    ).length;

    const overWipCols = columns.filter((col) => {
      if (!col.wipLimit) return false;
      const count = scopedTasks.filter((t) => t.columnId === col.id).length;
      return count > col.wipLimit;
    });

    let prDraft = 0;
    let prOpen = 0;
    let prMerged = 0;
    const activePrTasks: Task[] = [];

    for (const t of scopedTasks) {
      if (!t.pr) continue;
      if (t.pr.status === "merged") {
        prMerged += 1;
      } else if (t.pr.isDraft) {
        prDraft += 1;
        activePrTasks.push(t);
      } else {
        prOpen += 1;
        activePrTasks.push(t);
      }
      for (const rep of t.pr.replicatedPrs ?? []) {
        if (rep.status === "merged") prMerged += 1;
        else if (rep.isDraft) prDraft += 1;
        else prOpen += 1;
      }
    }

    const totalSubtasks = scopedTasks.reduce(
      (sum, t) => sum + t.checklist.length,
      0,
    );
    const doneSubtasks = scopedTasks.reduce(
      (sum, t) => sum + t.checklist.filter((c) => c.done).length,
      0,
    );

    return {
      total,
      done,
      completionPct,
      inFlight,
      overWipCols,
      prDraft,
      prOpen,
      prMerged,
      prTotal: prDraft + prOpen + prMerged,
      activePrTasks,
      totalSubtasks,
      doneSubtasks,
    };
  }, [scopedTasks, columns, doneColId, firstColId]);

  const activeCycle =
    cycles.find((c) => c.id === selectedCycleScope) ??
    cycles.find((c) => c.status === "active");

  const activeCycleProgress = useMemo(() => {
    if (!activeCycle) return null;
    const cycleTasks = tasks.filter((t) => t.cycleId === activeCycle.id);
    const completed = doneColId
      ? cycleTasks.filter((t) => t.columnId === doneColId).length
      : 0;
    const pct =
      cycleTasks.length > 0
        ? Math.round((completed / cycleTasks.length) * 100)
        : 0;
    return {
      total: cycleTasks.length,
      completed,
      pct,
    };
  }, [activeCycle, tasks, doneColId]);

  const workloadByAssignee = useMemo(() => {
    const rows = assignees.map((person) => {
      const owned = scopedTasks.filter((t) => t.assigneeId === person.id);
      const completed = doneColId
        ? owned.filter((t) => t.columnId === doneColId).length
        : 0;
      const active = owned.length - completed;
      return {
        person,
        total: owned.length,
        active,
        completed,
      };
    });
    const maxActive = Math.max(1, ...rows.map((r) => r.active));
    return { rows, maxActive };
  }, [assignees, scopedTasks, doneColId]);

  const assigneesById = useMemo(
    () => new Map(assignees.map((a) => [a.id, a])),
    [assignees],
  );

  return (
    <div className="secondary-view-wrap">
      <div className="board-subheader list-view-subheader">
        <div>
          <h1>Métricas de Engenharia</h1>
          <p>
            Acompanhe vazão do fluxo, carga da equipe, saúde de Pull Requests e
            progresso dos ciclos.
          </p>
        </div>

        {cyclesEnabled && cycles.length > 0 && (
          <label className="list-control-pill">
            <RepeatIcon size={12} className="control-icon" />
            <span className="list-control-label">Escopo</span>
            <select
              aria-label="Filtrar métricas por ciclo"
              value={selectedCycleScope}
              onChange={(e) => setSelectedCycleScope(e.target.value)}
            >
              <option value="all">Todo o projeto</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.status === "active"
                    ? " (Ativo)"
                    : c.status === "completed"
                      ? " (Concluído)"
                      : " (Próximo)"}
                </option>
              ))}
              <option value="none">Sem ciclo</option>
            </select>
            <ChevronDownIcon size={12} className="select-caret" />
          </label>
        )}
      </div>

      {/* Top KPI Row */}
      <div className="metrics-kpi-grid">
        <div className="panel-card metric-kpi-card">
          <span className="backlog-stat-label">Progresso das demandas</span>
          <div className="metric-kpi-value-row">
            <strong className="metric-kpi-big">{summary.completionPct}%</strong>
            <span className="metric-kpi-sub">
              {summary.done} de {summary.total} concluídas
            </span>
          </div>
          <div className="checklist-progress-track">
            <div
              className="checklist-progress-fill"
              style={{ width: `${summary.completionPct}%` }}
            />
          </div>
        </div>

        <div className="panel-card metric-kpi-card">
          <span className="backlog-stat-label">Em andamento no fluxo</span>
          <div className="metric-kpi-value-row">
            <strong className="metric-kpi-big">{summary.inFlight}</strong>
            <span className="metric-kpi-sub">
              {summary.doneSubtasks}/{summary.totalSubtasks} subtarefas feitas
            </span>
          </div>
          {summary.overWipCols.length > 0 ? (
            <span className="metric-warn-chip">
              <AlertTriangleIcon size={11} />
              WIP excedido em{" "}
              {summary.overWipCols.map((c) => c.title).join(", ")}
            </span>
          ) : (
            <span className="metric-ok-chip">Fluxo dentro dos limites WIP</span>
          )}
        </div>

        <div className="panel-card metric-kpi-card">
          <span className="backlog-stat-label">Saúde de Pull Requests</span>
          <div className="metric-kpi-value-row">
            <strong className="metric-kpi-big">{summary.prTotal}</strong>
            <span className="metric-kpi-sub">PRs vinculados</span>
          </div>
          <div className="metric-pr-chips">
            <span className="git-pill git-pill-pr-draft">
              {summary.prDraft} Draft
            </span>
            <span className="git-pill git-pill-pr-open">
              {summary.prOpen} Abertos
            </span>
            <span className="git-pill git-pill-pr-merged">
              {summary.prMerged} Mergeados
            </span>
          </div>
        </div>

        <div className="panel-card metric-kpi-card">
          <span className="backlog-stat-label">
            {cyclesEnabled && activeCycle
              ? `Ciclo: ${activeCycle.name}`
              : "Demandas críticas / altas"}
          </span>
          {cyclesEnabled && activeCycle && activeCycleProgress ? (
            <>
              <div className="metric-kpi-value-row">
                <strong className="metric-kpi-big backlog-stat-accent">
                  {activeCycleProgress.pct}%
                </strong>
                <span className="metric-kpi-sub">
                  {formatDueDateLabel(activeCycle.startDate)} →{" "}
                  {formatDueDateLabel(activeCycle.endDate)}
                </span>
              </div>
              <div className="checklist-progress-track">
                <div
                  className="checklist-progress-fill"
                  style={{ width: `${activeCycleProgress.pct}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="metric-kpi-value-row">
                <strong className="metric-kpi-big backlog-stat-warn">
                  {
                    scopedTasks.filter(
                      (t) =>
                        (t.priority === "urgent" || t.priority === "high") &&
                        t.columnId !== doneColId,
                    ).length
                  }
                </strong>
                <span className="metric-kpi-sub">em aberto</span>
              </div>
              <span className="metric-kpi-sub">
                Priorize bugs críticos no Backlog
              </span>
            </>
          )}
        </div>
      </div>

      {/* Analytics 2x2 Grid */}
      <div className="metrics-charts-grid">
        {/* 1. By Column */}
        <section className="panel-card metrics-panel">
          <h3 className="panel-section-heading">Demandas por etapa do fluxo</h3>
          <div className="metrics-bars-list">
            {columns.map((col) => {
              const count = scopedTasks.filter(
                (t) => t.columnId === col.id,
              ).length;
              const pct =
                summary.total > 0
                  ? Math.round((count / summary.total) * 100)
                  : 0;
              const overWip = Boolean(col.wipLimit && count > col.wipLimit);

              return (
                <div key={col.id} className="metric-bar-row">
                  <div className="metric-bar-label-row">
                    <span className="col-header-left">
                      <span
                        className="col-dot"
                        style={{ background: col.dotColor }}
                      />
                      <span>{col.title}</span>
                      {overWip && (
                        <span className="metric-wip-tag">
                          WIP {count}/{col.wipLimit}
                        </span>
                      )}
                    </span>
                    <span className="metric-bar-num">
                      <strong>{count}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="metric-bar-track">
                    <div
                      className="metric-bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: col.dotColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. By Type & Priority */}
        <section className="panel-card metrics-panel">
          <h3 className="panel-section-heading">
            Distribuição por tipo e prioridade
          </h3>

          <div className="metrics-split-cols">
            <div className="metrics-bars-list">
              <span className="auto-mini-label">Por tipo</span>
              {taskTypes.map((typeDef) => {
                const count = scopedTasks.filter(
                  (t) => t.type === typeDef.id,
                ).length;
                const pct =
                  summary.total > 0
                    ? Math.round((count / summary.total) * 100)
                    : 0;
                return (
                  <div key={typeDef.id} className="metric-bar-row">
                    <div className="metric-bar-label-row">
                      <span className="col-header-left">
                        <TaskTypeBadgeIcon
                          type={typeDef.id}
                          taskTypes={taskTypes}
                        />
                        <span>{typeDef.label}</span>
                      </span>
                      <span className="metric-bar-num">
                        <strong>{count}</strong>
                      </span>
                    </div>
                    <div className="metric-bar-track">
                      <div
                        className="metric-bar-fill"
                        style={{
                          width: `${pct}%`,
                          background: typeDef.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="metrics-bars-list">
              <span className="auto-mini-label">Por prioridade</span>
              {priorities.map((prioDef) => {
                const count = scopedTasks.filter(
                  (t) => t.priority === prioDef.id,
                ).length;
                const pct =
                  summary.total > 0
                    ? Math.round((count / summary.total) * 100)
                    : 0;
                return (
                  <div key={prioDef.id} className="metric-bar-row">
                    <div className="metric-bar-label-row">
                      <span className="col-header-left">
                        <span
                          className="col-dot"
                          style={{ background: prioDef.color }}
                        />
                        <span>{prioDef.label}</span>
                      </span>
                      <span className="metric-bar-num">
                        <strong>{count}</strong>
                      </span>
                    </div>
                    <div className="metric-bar-track">
                      <div
                        className="metric-bar-fill"
                        style={{
                          width: `${pct}%`,
                          background: prioDef.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Workload per Developer */}
        <section className="panel-card metrics-panel">
          <div className="metrics-panel-head">
            <h3 className="panel-section-heading">Carga por desenvolvedor</h3>
            <span className="metric-kpi-sub">Demandas em aberto</span>
          </div>
          <div className="metrics-bars-list">
            {workloadByAssignee.rows.map(({ person, total, active, completed }) => {
              const activePct = Math.round(
                (active / workloadByAssignee.maxActive) * 100,
              );

              return (
                <div key={person.id} className="metric-dev-row">
                  <div className="metric-bar-label-row">
                    <span className="col-header-left">
                      <span className="task-avatar">{person.initials}</span>
                      <span className="metric-dev-name">{person.name}</span>
                    </span>
                    <span className="metric-bar-num">
                      <strong>{active}</strong>{" "}
                      {active === 1 ? "em aberto" : "em aberto"}
                      {completed > 0 && (
                        <span className="metric-dev-done-note">
                          {" "}
                          · {completed}{" "}
                          {completed === 1 ? "concluída" : "concluídas"}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="metric-bar-track">
                    <div
                      className="metric-bar-fill"
                      style={{
                        width: `${activePct}%`,
                        background: "#8b5cf6",
                      }}
                    />
                  </div>
                  {total === 0 && (
                    <span className="metric-dev-empty">
                      Sem demandas atribuídas neste escopo
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Active Pull Requests Panel */}
        <section className="panel-card metrics-panel">
          <h3 className="panel-section-heading">
            Pull Requests em aberto ({summary.activePrTasks.length})
          </h3>

          {summary.activePrTasks.length === 0 ? (
            <div className="list-empty">
              Nenhum Pull Request em Draft ou aguardando review no momento.
            </div>
          ) : (
            <div className="metrics-pr-list">
              {summary.activePrTasks.map((task) => {
                const author =
                  (task.pr?.authorId
                    ? assigneesById.get(task.pr.authorId)
                    : undefined) ?? assigneesById.get(task.assigneeId);
                const reviewer = task.pr?.reviewerId
                  ? assigneesById.get(task.pr.reviewerId)
                  : undefined;
                const replicatedCount = task.pr?.replicatedPrs?.length ?? 0;

                return (
                  <button
                    key={task.id}
                    type="button"
                    className="metrics-pr-item"
                    onClick={() => onSelectTask(task)}
                  >
                    <div className="metrics-pr-item-top">
                      <span className="task-code">{task.code}</span>
                      <span
                        className={`git-pill ${
                          task.pr?.isDraft
                            ? "git-pill-pr-draft"
                            : "git-pill-pr-open"
                        }`}
                      >
                        {task.pr?.status === "merged" ? (
                          <GitMergeIcon size={11} />
                        ) : (
                          <GitPullRequestIcon size={11} />
                        )}
                        <span>
                          PR #{task.pr?.number} ·{" "}
                          {task.pr?.isDraft ? "Draft" : "Aberto"}
                        </span>
                      </span>
                      {replicatedCount > 0 && (
                        <span className="badge-subtle">
                          +{replicatedCount} cherry-pick
                        </span>
                      )}
                    </div>
                    <span className="metrics-pr-title">{task.title}</span>
                    <div className="metrics-pr-people">
                      <span className="metrics-pr-reviewer">
                        Aberto por:{" "}
                        <strong>{author?.name ?? "Não definido"}</strong>
                      </span>
                      <span className="metrics-pr-sep">·</span>
                      <span className="metrics-pr-reviewer">
                        Validação:{" "}
                        <strong>{reviewer?.name ?? "Aguardando revisor"}</strong>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
