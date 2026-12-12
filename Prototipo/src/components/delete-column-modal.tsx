import { useEffect, useState } from "react";
import type { ColumnDef, ColumnId } from "../types/kanban";
import { AlertTriangleIcon, CloseIcon } from "./icons";

interface DeleteColumnModalProps {
  column: ColumnDef;
  otherColumns: ColumnDef[];
  taskCount: number;
  onClose: () => void;
  onConfirm: (columnId: ColumnId, moveTasksToColumnId: ColumnId) => void;
}

export function DeleteColumnModal({
  column,
  otherColumns,
  taskCount,
  onClose,
  onConfirm,
}: DeleteColumnModalProps) {
  const [targetColumnId, setTargetColumnId] = useState<ColumnId>(
    otherColumns[0]?.id ?? "",
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetColumnId) return;
    onConfirm(column.id, targetColumnId);
    onClose();
  }

  return (
    <div className="overlay-backdrop overlay-center" onClick={onClose}>
      <div
        className="modal-card modal-card-sm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Excluir coluna ${column.title}`}
      >
        <div className="modal-header">
          <div className="delete-modal-title">
            <span className="danger-icon-badge">
              <AlertTriangleIcon size={15} />
            </span>
            <h2>Excluir coluna</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <p className="delete-modal-copy">
            {taskCount > 0 ? (
              <>
                A coluna <strong>{column.title}</strong> possui{" "}
                <strong>
                  {taskCount} {taskCount === 1 ? "tarefa" : "tarefas"}
                </strong>
                . Escolha para qual coluna deseja movê-las antes de excluir:
              </>
            ) : (
              <>
                Tem certeza que deseja excluir a coluna{" "}
                <strong>{column.title}</strong>? Regras de automação vinculadas
                a ela serão redirecionadas automaticamente.
              </>
            )}
          </p>

          {taskCount > 0 && (
            <label className="drawer-field">
              <span>Mover tarefas para</span>
              <select
                value={targetColumnId}
                onChange={(e) => setTargetColumnId(e.target.value)}
              >
                {otherColumns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="danger-btn">
              {taskCount > 0
                ? "Mover tarefas e excluir"
                : "Excluir coluna"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
