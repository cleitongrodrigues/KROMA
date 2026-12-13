import { useEffect, useState } from "react";
import type {
  Assignee,
  ColumnDef,
  ColumnId,
  Cycle,
  NamingConfig,
  Priority,
  PriorityDef,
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
import { formatDueDateLabel } from "../utils/date";
import { formatBranchName } from "../utils/naming";
import { CloseIcon } from "./icons";

interface NewTaskModalProps {
  columns: ColumnDef[];
  assignees: Assignee[];
  cycles: Cycle[];
  cyclesEnabled: boolean;
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  taskSizes: TaskSizeDef[];
  defaultColumn: ColumnId;
  nextCode: string;
  namingConfig: NamingConfig;
  onClose: () => void;
  onCreate: (task: Task) => void;
}

export function NewTaskModal({
  columns,
  assignees,
  cycles,
  cyclesEnabled,
  taskTypes,
  priorities,
  taskSizes,
  defaultColumn,
  nextCode,
  namingConfig,
  onClose,
  onCreate,
}: NewTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>(taskTypes[0]?.id ?? "feature");
  const [priority, setPriority] = useState<Priority>(
    priorities.find((p) => p.id === "medium")?.id ?? priorities[0]?.id ?? "medium",
  );
  const [size, setSize] = useState<TaskSize | "">("");
  const [cycleId, setCycleId] = useState<string>(
    cycles.find((c) => c.status === "active")?.id ?? "",
  );
  const [columnId, setColumnId] = useState<ColumnId>(
    columns.some((c) => c.id === defaultColumn)
      ? defaultColumn
      : (columns[0]?.id ?? "backlog"),
  );
  const [assigneeId, setAssigneeId] = useState(assignees[0]?.id ?? "mc");
  const [reviewerId, setReviewerId] = useState("");
  const [qaId, setQaId] = useState("");
  const [dueDateIso, setDueDateIso] = useState("2026-12-24");
  const [branch, setBranch] = useState("");

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const newTask: Task = {
      id: `${nextCode.toLowerCase()}-${Date.now()}`,
      code: nextCode,
      title: trimmed,
      description:
        description.trim() ||
        "Especificação técnica e critérios de aceite a definir com a equipe.",
      type,
      priority,
      size: size || undefined,
      columnId,
      assigneeId,
      reviewerId: reviewerId || undefined,
      qaId: qaId || undefined,
      cycleId: cyclesEnabled && cycleId ? cycleId : undefined,
      dueDate: dueDateIso ? formatDueDateLabel(dueDateIso) : "Sem data",
      branch: branch.trim() || undefined,
      checklist: [
        { id: "c1", label: "Implementar alteração principal", done: false },
        { id: "c2", label: "Adicionar testes automatizados", done: false },
      ],
    };

    onCreate(newTask);
    onClose();
  }

  return (
    <div className="overlay-backdrop overlay-center" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Criar nova tarefa"
      >
        <div className="modal-header">
          <div>
            <span className="modal-code-badge">{nextCode}</span>
            <h2>Nova Tarefa</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar modal"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="drawer-field">
            <span>Título</span>
            <input
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Implementar cache distribuído para tokens"
            />
          </label>

          <label className="drawer-field">
            <span>Descrição</span>
            <textarea
              className="drawer-textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o objetivo técnico e escopo da entrega..."
            />
          </label>

          <div className="drawer-meta-grid">
            <label className="drawer-field">
              <span>Coluna</span>
              <select
                value={columnId}
                onChange={(e) => setColumnId(e.target.value as ColumnId)}
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="drawer-field">
              <span>Tipo</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
              >
                {taskTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="drawer-field">
              <span>Prioridade</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                {priorities.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="drawer-field">
              <span>Dev</span>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                {assignees.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="drawer-meta-grid">
            <label className="drawer-field">
              <span>Code review</span>
              <select
                value={reviewerId}
                onChange={(e) => setReviewerId(e.target.value)}
              >
                <option value="">Definir depois</option>
                {assignees
                  .filter((person) => person.id !== assigneeId)
                  .map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className="drawer-field">
              <span>QA</span>
              <select value={qaId} onChange={(e) => setQaId(e.target.value)}>
                <option value="">Definir depois</option>
                {assignees
                  .filter((person) => person.id !== assigneeId)
                  .map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <div className="drawer-meta-grid">
            <label className="drawer-field">
              <span>Estimativa (opcional)</span>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as TaskSize | "")}
              >
                <option value="">Sem estimativa</option>
                {taskSizes.map((sz) => (
                  <option key={sz.id} value={sz.id}>
                    {sz.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="drawer-field">
              <span>Data de entrega</span>
              <input
                type="date"
                value={dueDateIso}
                onChange={(e) => setDueDateIso(e.target.value)}
              />
            </label>

            {cyclesEnabled && (
              <label className="drawer-field">
                <span>Ciclo / Sprint (opcional)</span>
                <select
                  value={cycleId}
                  onChange={(e) => setCycleId(e.target.value)}
                >
                  <option value="">Sem ciclo</option>
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.status === "active" ? " (Ativo)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="drawer-field">
              <span>Branch GitHub (opcional)</span>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder={formatBranchName(
                  {
                    code: nextCode,
                    title: title || "nova-demanda",
                    type,
                  },
                  namingConfig,
                )}
              />
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="primary-btn">
              Criar tarefa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
