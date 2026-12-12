import { useEffect } from "react";
import { AlertTriangleIcon, CloseIcon } from "./icons";

export interface PendingDeleteAction {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

interface ConfirmDeleteModalProps {
  pending: PendingDeleteAction;
  onClose: () => void;
}

export function ConfirmDeleteModal({
  pending,
  onClose,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleConfirm() {
    pending.onConfirm();
    onClose();
  }

  return (
    <div className="overlay-backdrop overlay-center" onClick={onClose}>
      <div
        className="modal-card modal-card-sm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={pending.title}
      >
        <div className="modal-header">
          <div className="delete-modal-title">
            <span className="danger-icon-badge">
              <AlertTriangleIcon size={15} />
            </span>
            <h2>{pending.title}</h2>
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

        <div className="modal-form">
          <p className="delete-modal-copy">{pending.description}</p>

          <div className="modal-footer">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className="danger-btn"
              onClick={handleConfirm}
            >
              {pending.confirmLabel ?? "Excluir"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
