import { useEffect, useRef, useState } from "react";
import type {
  Assignee,
  ColumnDef,
  ColumnId,
  Cycle,
  PriorityDef,
  TaskSizeDef,
  TaskTypeDef,
} from "../types/kanban";
import {
  parseMarkdownTasks,
  type ParsedMarkdownTask,
} from "../utils/markdown-import";
import {
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  FileTextIcon,
  UploadIcon,
} from "./icons";
import { PrioritySignal, TaskTypeBadgeIcon } from "./task-card";
import { UserAvatar } from "./user-avatar";

export interface ImportMarkdownPayload {
  tasks: ParsedMarkdownTask[];
  columnId: ColumnId;
  assigneeId: string;
  cycleId?: string;
}

interface ImportMdModalProps {
  columns: ColumnDef[];
  assignees: Assignee[];
  cycles: Cycle[];
  cyclesEnabled: boolean;
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  taskSizes: TaskSizeDef[];
  currentUser: Assignee;
  onClose: () => void;
  onConfirm: (payload: ImportMarkdownPayload) => void;
}

const SAMPLE_MD = `### Tarefa 01 — Autenticação OAuth com GitHub
- **Tipo:** Feature
- **Prioridade:** Alta
- **Estimativa:** M
- **Objetivo:** Permitir login de desenvolvedores com conta GitHub e vincular perfil automaticamente.
- **O que fazer:**
  - Configurar fluxo OAuth e callback seguro
  - Salvar token criptografado no banco
  - Exibir status de conexão no perfil

### Tarefa 02 — Corrigir timeout no webhook de PR
- **Tipo:** Bug
- **Prioridade:** Crítica
- **Objetivo:** Evitar perda de eventos quando o endpoint recebe múltiplas entregas simultâneas.
- **O que fazer:**
  - Adicionar fila assíncrona para processamento
  - Registrar logs de reentrega`;

export function ImportMdModal({
  columns,
  assignees,
  cycles,
  cyclesEnabled,
  taskTypes,
  priorities,
  taskSizes,
  currentUser,
  onClose,
  onConfirm,
}: ImportMdModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [rawMarkdown, setRawMarkdown] = useState<string>("");
  const [parsedTasks, setParsedTasks] = useState<ParsedMarkdownTask[]>([]);
  const [targetColumnId, setTargetColumnId] = useState<ColumnId>(
    columns[0]?.id ?? "backlog",
  );
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<string>(
    currentUser.id,
  );
  const [defaultCycleId, setDefaultCycleId] = useState<string>(
    cycles.find((c) => c.status === "active")?.id ?? "",
  );
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleMarkdownChange(text: string) {
    setRawMarkdown(text);
    const parsed = parseMarkdownTasks(text, {
      taskTypes,
      priorities,
      taskSizes,
      columns,
    });
    setParsedTasks(parsed);
  }

  function loadFile(file: File) {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      handleMarkdownChange(content);
    };
    reader.readAsText(file, "utf-8");
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  }

  function toggleTaskSelection(id: string) {
    setParsedTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, selected: !t.selected } : t)),
    );
  }

  const allSelected =
    parsedTasks.length > 0 && parsedTasks.every((t) => t.selected);

  function toggleAll() {
    const next = !allSelected;
    setParsedTasks((prev) => prev.map((t) => ({ ...t, selected: next })));
  }

  const selectedTasks = parsedTasks.filter((t) => t.selected);
  const selectedAssignee = assignees.find((a) => a.id === defaultAssigneeId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedTasks.length === 0) return;
    onConfirm({
      tasks: selectedTasks,
      columnId: targetColumnId,
      assigneeId: defaultAssigneeId,
      cycleId: cyclesEnabled && defaultCycleId ? defaultCycleId : undefined,
    });
    onClose();
  }

  return (
    <div
      className="overlay-backdrop overlay-center pr-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="task-detail-modal jira-modal pr-jira-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Importar tarefas de arquivo Markdown (.md)"
      >
        <header className="detail-modal-header jira-modal-header">
          <div className="jira-breadcrumb-row">
            <span className="jira-crumb-current">
              <span className="jira-subtask-badge-icon">
                <FileTextIcon size={13} />
              </span>
              <span>Importar Markdown (.md)</span>
            </span>
            {fileName && (
              <>
                <span className="jira-crumb-sep">/</span>
                <span className="pr-jira-repo-label">{fileName}</span>
              </>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar"
          >
            <CloseIcon size={16} />
          </button>
        </header>

        <form className="pr-wide-form" onSubmit={handleSubmit}>
          <div className="detail-modal-grid jira-modal-grid">
            {/* Left Column: Upload / Paste MD + Preview Table */}
            <div className="detail-modal-main jira-main-col">
              <section className="jira-section">
                <div className="import-md-head-row">
                  <label
                    className="jira-section-heading"
                    htmlFor="import-md-textarea"
                  >
                    Arquivo ou conteúdo Markdown
                  </label>
                  <div className="import-md-head-actions">
                    <button
                      type="button"
                      className="secondary-btn import-md-small-btn"
                      onClick={() => {
                        setFileName("exemplo-tarefas.md");
                        handleMarkdownChange(SAMPLE_MD);
                      }}
                    >
                      Carregar exemplo
                    </button>
                    <button
                      type="button"
                      className="secondary-btn import-md-small-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadIcon size={12} />
                      <span>Selecionar .md</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".md,.markdown,.txt"
                      onChange={handleFileChange}
                      hidden
                    />
                  </div>
                </div>

                <div
                  className={`import-md-dropzone${isDraggingFile ? " is-dragging" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                >
                  <textarea
                    id="import-md-textarea"
                    className="drawer-textarea jira-desc-textarea import-md-textarea"
                    rows={6}
                    value={rawMarkdown}
                    onChange={(e) => handleMarkdownChange(e.target.value)}
                    placeholder={
                      "Arraste um arquivo .md aqui, clique em \"Selecionar .md\" ou cole o conteúdo gerado pela IA...\n\nFormatos aceitos:\n• Títulos ### Tarefa 01 — Título ou ## Título\n• Metadados: **Tipo:**, **Prioridade:**, **Estimativa:**, **Objetivo:**\n• Subtarefas: itens sob **O que fazer:** ou checkboxes - [ ] ..."
                    }
                  />
                </div>
              </section>

              {/* Parsed Tasks Preview Grid */}
              <section className="jira-section pr-jira-replicate-section">
                <div className="pr-multi-branch-head">
                  <div>
                    <span className="jira-section-heading">
                      Pré-visualização das tarefas detectadas
                    </span>
                    <p className="field-helper">
                      Revise e marque as tarefas que deseja criar no projeto.
                    </p>
                  </div>
                  {parsedTasks.length > 0 && (
                    <span className="badge-subtle">
                      {selectedTasks.length} de {parsedTasks.length}{" "}
                      {selectedTasks.length === 1
                        ? "selecionada"
                        : "selecionadas"}
                    </span>
                  )}
                </div>

                {parsedTasks.length > 0 ? (
                  <div className="jira-subtasks-table-wrap import-md-preview-wrap">
                    <table className="jira-subtasks-table import-md-table">
                      <thead>
                        <tr>
                          <th className="import-md-col-check">
                            <button
                              type="button"
                              className={`row-checkbox${allSelected ? " is-checked" : ""}`}
                              onClick={toggleAll}
                              aria-label="Selecionar todas as tarefas"
                            >
                              {allSelected && <CheckIcon size={10} />}
                            </button>
                          </th>
                          <th>Tarefa</th>
                          <th className="import-md-col-type">Tipo</th>
                          <th className="import-md-col-prio">Prio.</th>
                          <th className="import-md-col-subs">Subtarefas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedTasks.map((item) => {
                          const typeDef = taskTypes.find(
                            (t) => t.id === item.type,
                          );
                          const prioDef = priorities.find(
                            (p) => p.id === item.priority,
                          );
                          return (
                            <tr
                              key={item.id}
                              className={`import-md-row${item.selected ? " is-selected" : ""}`}
                              onClick={() => toggleTaskSelection(item.id)}
                            >
                              <td>
                                <span
                                  className={`checklist-box${item.selected ? " is-checked" : ""}`}
                                >
                                  {item.selected && <CheckIcon size={11} />}
                                </span>
                              </td>
                              <td>
                                <div className="import-md-task-title">
                                  {item.title}
                                </div>
                                {item.sourceLabel && (
                                  <div className="import-md-task-phase">
                                    {item.sourceLabel}
                                  </div>
                                )}
                              </td>
                              <td>
                                <span className="import-md-type-cell">
                                  <TaskTypeBadgeIcon type={item.type} />
                                  <span>{typeDef?.label ?? item.type}</span>
                                </span>
                              </td>
                              <td>
                                <span
                                  className="import-md-prio-cell"
                                  title={prioDef?.label ?? item.priority}
                                >
                                  <PrioritySignal priority={item.priority} />
                                  <span>{prioDef?.label ?? item.priority}</span>
                                </span>
                              </td>
                              <td>
                                <span className="import-md-subs-count">
                                  {item.subtasks.length > 0
                                    ? `${item.subtasks.length} ${
                                        item.subtasks.length === 1
                                          ? "item"
                                          : "itens"
                                      }`
                                    : "—"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="import-md-empty">
                    Nenhuma tarefa detectada ainda. Selecione um arquivo{" "}
                    <code>.md</code> ou cole o texto acima para visualizar.
                  </div>
                )}
              </section>
            </div>

            {/* Right Sidebar: Import Defaults */}
            <aside className="detail-modal-aside jira-aside-col">
              <div className="jira-accordion-card">
                <div className="jira-accordion-head pr-jira-card-head">
                  <span className="jira-accordion-title">
                    <span>Configurações da importação</span>
                  </span>
                </div>
                <div className="jira-accordion-body">
                  <div className="jira-info-grid">
                    <span className="jira-info-label">Coluna inicial</span>
                    <div className="jira-select-box">
                      <select
                        className="jira-prop-select"
                        value={targetColumnId}
                        onChange={(e) => setTargetColumnId(e.target.value)}
                        aria-label="Coluna inicial das tarefas importadas"
                      >
                        {columns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>

                    <span className="jira-info-label">Responsável</span>
                    <div className="jira-select-box">
                      {selectedAssignee && (
                        <UserAvatar user={selectedAssignee} />
                      )}
                      <select
                        className="jira-prop-select"
                        value={defaultAssigneeId}
                        onChange={(e) => setDefaultAssigneeId(e.target.value)}
                        aria-label="Responsável padrão"
                      >
                        {assignees.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>

                    {cyclesEnabled && cycles.length > 0 && (
                      <>
                        <span className="jira-info-label">Sprint</span>
                        <div className="jira-select-box">
                          <select
                            className="jira-prop-select"
                            value={defaultCycleId}
                            onChange={(e) => setDefaultCycleId(e.target.value)}
                            aria-label="Sprint padrão"
                          >
                            <option value="">Sem ciclo</option>
                            {cycles.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDownIcon size={12} className="jira-select-caret" />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>

          <footer className="pr-wide-footer">
            <span className="pr-footer-hint">
              {selectedTasks.length > 0
                ? `${selectedTasks.length} ${
                    selectedTasks.length === 1
                      ? "tarefa pronta para importação"
                      : "tarefas prontas para importação"
                  } em ${
                    columns.find((c) => c.id === targetColumnId)?.title ??
                    targetColumnId
                  }.`
                : "Carregue um arquivo .md ou cole as tarefas para importar."}
            </span>
            <div className="pr-footer-btns">
              <button
                type="button"
                className="secondary-btn"
                onClick={onClose}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="primary-btn"
                disabled={selectedTasks.length === 0}
              >
                <UploadIcon size={13} />
                <span>
                  Importar{" "}
                  {selectedTasks.length > 0 ? selectedTasks.length : ""}{" "}
                  {selectedTasks.length === 1 ? "tarefa" : "tarefas"}
                </span>
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
