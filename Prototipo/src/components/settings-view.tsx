import { useRef, useState } from "react";
import { COLUMN_COLORS } from "../data/initial-data";
import type {
  Assignee,
  Cycle,
  PriorityDef,
  ProjectInfo,
  RefinementConfig,
  Task,
  TaskSizeDef,
  TaskTypeDef,
} from "../types/kanban";
import { formatDueDateLabel } from "../utils/date";
import {
  ArrowRightIcon,
  CheckIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";

function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const CATEGORY_PRESETS = [
  "Desenvolvimento",
  "Produto",
  "Infraestrutura",
  "Operações",
  "Dados & IA",
  "Design",
];

interface SettingsViewProps {
  project: ProjectInfo;
  prefix: string;
  repo: string;
  repoConnected: boolean;
  assignees: Assignee[];
  tasks: Task[];
  refinementConfig: RefinementConfig;
  cycles: Cycle[];
  cyclesEnabled: boolean;
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  taskSizes: TaskSizeDef[];
  onAddTaskType: (item: TaskTypeDef) => void;
  onUpdateTaskType: (id: string, patch: Partial<TaskTypeDef>) => void;
  onDeleteTaskType: (id: string) => void;
  onAddPriority: (item: PriorityDef) => void;
  onUpdatePriority: (id: string, patch: Partial<PriorityDef>) => void;
  onDeletePriority: (id: string) => void;
  onAddTaskSize: (item: TaskSizeDef) => void;
  onUpdateTaskSize: (id: string, patch: Partial<TaskSizeDef>) => void;
  onDeleteTaskSize: (id: string) => void;
  onUpdateProject: (patch: Partial<ProjectInfo>) => void;
  onAddAssignee: (member: Assignee) => void;
  onUpdateAssignee: (memberId: string, patch: Partial<Assignee>) => void;
  onRemoveAssignee: (memberId: string) => void;
  onUpdateRefinement: (patch: Partial<RefinementConfig>) => void;
  onToggleCyclesEnabled: () => void;
  onAddCycle: (cycle: Cycle) => void;
  onUpdateCycle: (cycleId: string, patch: Partial<Cycle>) => void;
  onSetActiveCycle: (cycleId: string) => void;
  onDeleteCycle: (cycleId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onResetSession: () => void;
  onNavigateAutomations: () => void;
}

export function SettingsView({
  project,
  prefix,
  repo,
  repoConnected,
  assignees,
  tasks,
  refinementConfig,
  cycles,
  cyclesEnabled,
  taskTypes,
  priorities,
  taskSizes,
  onAddTaskType,
  onUpdateTaskType,
  onDeleteTaskType,
  onAddPriority,
  onUpdatePriority,
  onDeletePriority,
  onAddTaskSize,
  onUpdateTaskSize,
  onDeleteTaskSize,
  onUpdateProject,
  onAddAssignee,
  onUpdateAssignee,
  onRemoveAssignee,
  onUpdateRefinement,
  onToggleCyclesEnabled,
  onAddCycle,
  onUpdateCycle,
  onSetActiveCycle,
  onDeleteCycle,
  onExportBackup,
  onImportBackup,
  onResetSession,
  onNavigateAutomations,
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<"general" | "catalogs">("general");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("");
  const [newMemberGithub, setNewMemberGithub] = useState("");
  const [newMemberCollab, setNewMemberCollab] = useState(true);

  // Task Types CRUD state
  const [newTypeLabel, setNewTypeLabel] = useState("");
  const [newTypePrefix, setNewTypePrefix] = useState("feat");
  const [newTypeColor, setNewTypeColor] = useState("#8b5cf6");
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [editTypeLabel, setEditTypeLabel] = useState("");
  const [editTypePrefix, setEditTypePrefix] = useState("");
  const [editTypeColor, setEditTypeColor] = useState("#8b5cf6");

  // Priorities CRUD state
  const [newPrioLabel, setNewPrioLabel] = useState("");
  const [newPrioColor, setNewPrioColor] = useState("#f59e0b");
  const [newPrioLevel, setNewPrioLevel] = useState(2);
  const [editingPrioId, setEditingPrioId] = useState<string | null>(null);
  const [editPrioLabel, setEditPrioLabel] = useState("");
  const [editPrioColor, setEditPrioColor] = useState("#f59e0b");
  const [editPrioLevel, setEditPrioLevel] = useState(2);

  // Sizes CRUD state
  const [newSizeId, setNewSizeId] = useState("");
  const [newSizeLabel, setNewSizeLabel] = useState("");
  const [editingSizeId, setEditingSizeId] = useState<string | null>(null);
  const [editSizeLabel, setEditSizeLabel] = useState("");
  const [newCycleName, setNewCycleName] = useState("");
  const [newCycleStart, setNewCycleStart] = useState("2027-01-04");
  const [newCycleEnd, setNewCycleEnd] = useState("2027-01-15");
  const [editingCycleId, setEditingCycleId] = useState<string | null>(null);
  const [editCycleName, setEditCycleName] = useState("");
  const [editCycleStart, setEditCycleStart] = useState("");
  const [editCycleEnd, setEditCycleEnd] = useState("");
  const [editCycleStatus, setEditCycleStatus] =
    useState<Cycle["status"]>("active");
  const [backupStatus, setBackupStatus] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleAddCycleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = newCycleName.trim();
    if (!name) return;
    onAddCycle({
      id: `cycle-${Date.now()}`,
      name,
      startDate: newCycleStart,
      endDate: newCycleEnd,
      status: cycles.some((c) => c.status === "active") ? "upcoming" : "active",
    });
    setNewCycleName("");
  }

  function startEditCycle(cycle: Cycle) {
    setEditingCycleId(cycle.id);
    setEditCycleName(cycle.name);
    setEditCycleStart(cycle.startDate);
    setEditCycleEnd(cycle.endDate);
    setEditCycleStatus(cycle.status);
  }

  function saveEditCycle(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCycleId) return;
    const trimmed = editCycleName.trim();
    if (!trimmed) return;
    onUpdateCycle(editingCycleId, {
      name: trimmed,
      startDate: editCycleStart,
      endDate: editCycleEnd,
      status: editCycleStatus,
    });
    setEditingCycleId(null);
  }

  function handleAddMemberSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = newMemberName.trim();
    if (!name) return;

    const role = newMemberRole.trim() || "Software Engineer";
    const ghHandle = newMemberGithub.trim().replace(/^@/, "");
    const id = `usr-${Date.now()}`;
    onAddAssignee({
      id,
      name,
      role,
      initials: computeInitials(name),
      githubUsername: ghHandle || undefined,
      isRepoCollaborator: newMemberCollab,
    });
    setNewMemberName("");
    setNewMemberRole("");
    setNewMemberGithub("");
    setNewMemberCollab(true);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const result = onImportBackup(content);
      setBackupStatus({
        kind: result.ok ? "ok" : "err",
        text: result.message,
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleExportClick() {
    onExportBackup();
    setBackupStatus({
      kind: "ok",
      text: "Backup exportado com sucesso (.json).",
    });
  }

  function handleAddTypeSubmit(e: React.FormEvent) {
    e.preventDefault();
    const label = newTypeLabel.trim();
    if (!label) return;
    const slug =
      label
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `tipo-${Date.now()}`;
    const id = taskTypes.some((t) => t.id === slug)
      ? `${slug}-${Date.now().toString().slice(-3)}`
      : slug;
    const gitPrefix =
      newTypePrefix
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "") || "feat";
    onAddTaskType({ id, label, color: newTypeColor, gitPrefix });
    setNewTypeLabel("");
    setNewTypePrefix("feat");
  }

  function startEditType(t: TaskTypeDef) {
    setEditingTypeId(t.id);
    setEditTypeLabel(t.label);
    setEditTypePrefix(t.gitPrefix);
    setEditTypeColor(t.color);
  }

  function saveEditType(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTypeId || !editTypeLabel.trim()) return;
    const gitPrefix =
      editTypePrefix
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "") || "feat";
    onUpdateTaskType(editingTypeId, {
      label: editTypeLabel.trim(),
      gitPrefix,
      color: editTypeColor,
    });
    setEditingTypeId(null);
  }

  function handleAddPrioSubmit(e: React.FormEvent) {
    e.preventDefault();
    const label = newPrioLabel.trim();
    if (!label) return;
    const slug =
      label
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `prio-${Date.now()}`;
    const id = priorities.some((p) => p.id === slug)
      ? `${slug}-${Date.now().toString().slice(-3)}`
      : slug;
    onAddPriority({ id, label, color: newPrioColor, level: newPrioLevel });
    setNewPrioLabel("");
  }

  function startEditPrio(p: PriorityDef) {
    setEditingPrioId(p.id);
    setEditPrioLabel(p.label);
    setEditPrioColor(p.color);
    setEditPrioLevel(p.level);
  }

  function saveEditPrio(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPrioId || !editPrioLabel.trim()) return;
    onUpdatePriority(editingPrioId, {
      label: editPrioLabel.trim(),
      color: editPrioColor,
      level: editPrioLevel,
    });
    setEditingPrioId(null);
  }

  function handleAddSizeSubmit(e: React.FormEvent) {
    e.preventDefault();
    const rawId = newSizeId.trim().toUpperCase().slice(0, 6);
    const label = newSizeLabel.trim() || (rawId ? `Tamanho ${rawId}` : "");
    if (!rawId || !label) return;
    if (taskSizes.some((s) => s.id.toUpperCase() === rawId)) return;
    onAddTaskSize({ id: rawId, label });
    setNewSizeId("");
    setNewSizeLabel("");
  }

  function startEditSize(s: TaskSizeDef) {
    setEditingSizeId(s.id);
    setEditSizeLabel(s.label);
  }

  function saveEditSize(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSizeId || !editSizeLabel.trim()) return;
    onUpdateTaskSize(editingSizeId, { label: editSizeLabel.trim() });
    setEditingSizeId(null);
  }

  const refinementCriteria: {
    key: keyof Omit<RefinementConfig, "enabled">;
    label: string;
    hint: string;
  }[] = [
    {
      key: "requireDescription",
      label: "Descrição detalhada",
      hint: "Mínimo de 20 caracteres explicando o escopo da demanda.",
    },
    {
      key: "requireChecklist",
      label: "Pelo menos 1 subtarefa",
      hint: "Checklist inicial quebrando os passos técnicos de entrega.",
    },
    {
      key: "requireDueDate",
      label: "Data de entrega",
      hint: "Previsão definida no calendário para acompanhamento.",
    },
    {
      key: "requireSize",
      label: "Estimativa (P / M / G / GG)",
      hint: "Tamanho de esforço definido antes de entrar em A Fazer.",
    },
  ];

  return (
    <div className="secondary-view-wrap">
      <nav
        className="settings-page-tabs"
        role="tablist"
        aria-label="Páginas de configuração"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "general"}
          className={`settings-page-tab${activeTab === "general" ? " is-active" : ""}`}
          onClick={() => setActiveTab("general")}
        >
          Geral &amp; Fluxo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "catalogs"}
          className={`settings-page-tab${activeTab === "catalogs" ? " is-active" : ""}`}
          onClick={() => setActiveTab("catalogs")}
        >
          Tipos, Prioridades &amp; Estimativas
        </button>
      </nav>

      <div className="board-subheader">
        <div>
          <h1>
            {activeTab === "general"
              ? "Configurações do Projeto"
              : "Tipos, Prioridades & Estimativas"}
          </h1>
          <p>
            {activeTab === "general"
              ? "Personalize identidade, equipe, critérios da trava de refinamento, ciclos e backup dos dados."
              : "Cadastre e personalize as opções de propriedades exibidas nos cards, filtros, modal de detalhes e métricas."}
          </p>
        </div>
      </div>

      {activeTab === "catalogs" ? (
        <div className="catalogs-grid">
          {/* 1. Task Types */}
          <section className="panel-card settings-card">
            <div className="settings-card-head">
              <div>
                <h3 className="panel-section-heading">Tipos de demanda</h3>
                <p className="settings-card-sub">
                  Defina os tipos disponíveis nos cards e o prefixo usado em
                  branches e pré-commits.
                </p>
              </div>
              <span className="column-count">{taskTypes.length}</span>
            </div>

            <div className="catalog-list">
              {taskTypes.map((t) => {
                const count = tasks.filter((tk) => tk.type === t.id).length;
                const isEditing = editingTypeId === t.id;
                if (isEditing) {
                  return (
                    <form
                      key={t.id}
                      className="catalog-edit-card"
                      onSubmit={saveEditType}
                    >
                      <div className="catalog-edit-inputs">
                        <input
                          type="text"
                          required
                          autoFocus
                          value={editTypeLabel}
                          onChange={(e) => setEditTypeLabel(e.target.value)}
                          placeholder="Nome do tipo"
                          aria-label="Editar nome do tipo"
                        />
                        <input
                          type="text"
                          required
                          value={editTypePrefix}
                          onChange={(e) => setEditTypePrefix(e.target.value)}
                          placeholder="Prefixo Git (ex: feat)"
                          aria-label="Editar prefixo Git"
                        />
                      </div>
                      <div className="catalog-color-row">
                        {COLUMN_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            className={`color-swatch${editTypeColor === c.value ? " is-active" : ""}`}
                            style={{ backgroundColor: c.value }}
                            title={c.label}
                            onClick={() => setEditTypeColor(c.value)}
                          />
                        ))}
                      </div>
                      <div className="cycle-edit-actions">
                        <button type="submit" className="primary-btn credential-btn">
                          Salvar
                        </button>
                        <button
                          type="button"
                          className="secondary-btn credential-btn"
                          onClick={() => setEditingTypeId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  );
                }
                return (
                  <div key={t.id} className="catalog-row">
                    <div className="catalog-row-main">
                      <span
                        className="column-dot"
                        style={{ backgroundColor: t.color }}
                      />
                      <strong>{t.label}</strong>
                      <code className="catalog-code">{t.gitPrefix}/</code>
                    </div>
                    <div className="catalog-row-actions">
                      <span className="member-task-count">{count}</span>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Editar tipo"
                        onClick={() => startEditType(t)}
                      >
                        <EditIcon size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger-icon-btn"
                        disabled={taskTypes.length <= 1}
                        title={
                          taskTypes.length <= 1
                            ? "Mantenha ao menos 1 tipo"
                            : count > 0
                              ? `Excluir e migrar ${count} tarefa(s)`
                              : "Excluir tipo"
                        }
                        onClick={() => onDeleteTaskType(t.id)}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form className="catalog-add-form" onSubmit={handleAddTypeSubmit}>
              <div className="catalog-add-inputs">
                <input
                  type="text"
                  required
                  value={newTypeLabel}
                  onChange={(e) => setNewTypeLabel(e.target.value)}
                  placeholder="Novo tipo (ex: Hotfix)"
                  aria-label="Nome do novo tipo"
                />
                <input
                  type="text"
                  required
                  value={newTypePrefix}
                  onChange={(e) => setNewTypePrefix(e.target.value)}
                  placeholder="Prefixo Git (ex: hotfix)"
                  aria-label="Prefixo Git do novo tipo"
                />
              </div>
              <div className="catalog-add-footer">
                <div className="catalog-color-row">
                  {COLUMN_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`color-swatch${newTypeColor === c.value ? " is-active" : ""}`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                      onClick={() => setNewTypeColor(c.value)}
                    />
                  ))}
                </div>
                <button type="submit" className="primary-btn add-member-btn">
                  <PlusIcon size={13} />
                  <span>Adicionar</span>
                </button>
              </div>
            </form>
          </section>

          {/* 2. Priorities */}
          <section className="panel-card settings-card">
            <div className="settings-card-head">
              <div>
                <h3 className="panel-section-heading">Prioridades</h3>
                <p className="settings-card-sub">
                  Personalize rótulos, cores e o nível de urgência exibido nos
                  cards e métricas.
                </p>
              </div>
              <span className="column-count">{priorities.length}</span>
            </div>

            <div className="catalog-list">
              {priorities.map((p) => {
                const count = tasks.filter((tk) => tk.priority === p.id).length;
                const isEditing = editingPrioId === p.id;
                if (isEditing) {
                  return (
                    <form
                      key={p.id}
                      className="catalog-edit-card"
                      onSubmit={saveEditPrio}
                    >
                      <div className="catalog-edit-inputs">
                        <input
                          type="text"
                          required
                          autoFocus
                          value={editPrioLabel}
                          onChange={(e) => setEditPrioLabel(e.target.value)}
                          placeholder="Nome da prioridade"
                          aria-label="Editar nome da prioridade"
                        />
                        <select
                          value={editPrioLevel}
                          onChange={(e) => setEditPrioLevel(Number(e.target.value))}
                          aria-label="Nível de urgência"
                        >
                          <option value={4}>Nível 4 (Máximo)</option>
                          <option value={3}>Nível 3 (Alto)</option>
                          <option value={2}>Nível 2 (Médio)</option>
                          <option value={1}>Nível 1 (Baixo)</option>
                        </select>
                      </div>
                      <div className="catalog-color-row">
                        {COLUMN_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            className={`color-swatch${editPrioColor === c.value ? " is-active" : ""}`}
                            style={{ backgroundColor: c.value }}
                            title={c.label}
                            onClick={() => setEditPrioColor(c.value)}
                          />
                        ))}
                      </div>
                      <div className="cycle-edit-actions">
                        <button type="submit" className="primary-btn credential-btn">
                          Salvar
                        </button>
                        <button
                          type="button"
                          className="secondary-btn credential-btn"
                          onClick={() => setEditingPrioId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  );
                }
                return (
                  <div key={p.id} className="catalog-row">
                    <div className="catalog-row-main">
                      <span
                        className="column-dot"
                        style={{ backgroundColor: p.color }}
                      />
                      <strong>{p.label}</strong>
                      <span className="catalog-level-pill">N{p.level}</span>
                    </div>
                    <div className="catalog-row-actions">
                      <span className="member-task-count">{count}</span>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Editar prioridade"
                        onClick={() => startEditPrio(p)}
                      >
                        <EditIcon size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger-icon-btn"
                        disabled={priorities.length <= 1}
                        title={
                          priorities.length <= 1
                            ? "Mantenha ao menos 1 prioridade"
                            : count > 0
                              ? `Excluir e migrar ${count} tarefa(s)`
                              : "Excluir prioridade"
                        }
                        onClick={() => onDeletePriority(p.id)}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form className="catalog-add-form" onSubmit={handleAddPrioSubmit}>
              <div className="catalog-add-inputs">
                <input
                  type="text"
                  required
                  value={newPrioLabel}
                  onChange={(e) => setNewPrioLabel(e.target.value)}
                  placeholder="Nova prioridade (ex: Bloqueante)"
                  aria-label="Nome da nova prioridade"
                />
                <select
                  value={newPrioLevel}
                  onChange={(e) => setNewPrioLevel(Number(e.target.value))}
                  aria-label="Nível da nova prioridade"
                >
                  <option value={4}>Nível 4 (Máximo)</option>
                  <option value={3}>Nível 3 (Alto)</option>
                  <option value={2}>Nível 2 (Médio)</option>
                  <option value={1}>Nível 1 (Baixo)</option>
                </select>
              </div>
              <div className="catalog-add-footer">
                <div className="catalog-color-row">
                  {COLUMN_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`color-swatch${newPrioColor === c.value ? " is-active" : ""}`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                      onClick={() => setNewPrioColor(c.value)}
                    />
                  ))}
                </div>
                <button type="submit" className="primary-btn add-member-btn">
                  <PlusIcon size={13} />
                  <span>Adicionar</span>
                </button>
              </div>
            </form>
          </section>

          {/* 3. Sizes / Estimates */}
          <section className="panel-card settings-card">
            <div className="settings-card-head">
              <div>
                <h3 className="panel-section-heading">Estimativas / Tamanhos</h3>
                <p className="settings-card-sub">
                  Cadastre a escala usada pelo time (camisetas P/M/G, Fibonacci
                  1/2/3/5 ou horas).
                </p>
              </div>
              <span className="column-count">{taskSizes.length}</span>
            </div>

            <div className="catalog-list">
              {taskSizes.map((s) => {
                const count = tasks.filter((tk) => tk.size === s.id).length;
                const isEditing = editingSizeId === s.id;
                if (isEditing) {
                  return (
                    <form
                      key={s.id}
                      className="catalog-edit-card"
                      onSubmit={saveEditSize}
                    >
                      <div className="catalog-edit-inputs">
                        <code className="catalog-code">{s.id}</code>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={editSizeLabel}
                          onChange={(e) => setEditSizeLabel(e.target.value)}
                          placeholder="Descrição (ex: 3 pontos)"
                          aria-label="Editar descrição da estimativa"
                        />
                      </div>
                      <div className="cycle-edit-actions">
                        <button type="submit" className="primary-btn credential-btn">
                          Salvar
                        </button>
                        <button
                          type="button"
                          className="secondary-btn credential-btn"
                          onClick={() => setEditingSizeId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  );
                }
                return (
                  <div key={s.id} className="catalog-row">
                    <div className="catalog-row-main">
                      <code className="catalog-code">{s.id}</code>
                      <strong>{s.label}</strong>
                    </div>
                    <div className="catalog-row-actions">
                      <span className="member-task-count">{count}</span>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Editar estimativa"
                        onClick={() => startEditSize(s)}
                      >
                        <EditIcon size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger-icon-btn"
                        title={
                          count > 0
                            ? `Excluir (limpará estimativa de ${count} tarefa(s))`
                            : "Excluir estimativa"
                        }
                        onClick={() => onDeleteTaskSize(s.id)}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form className="catalog-add-form" onSubmit={handleAddSizeSubmit}>
              <div className="catalog-add-inputs">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={newSizeId}
                  onChange={(e) => setNewSizeId(e.target.value)}
                  placeholder="Sigla (ex: XG ou 5)"
                  aria-label="Sigla da nova estimativa"
                />
                <input
                  type="text"
                  value={newSizeLabel}
                  onChange={(e) => setNewSizeLabel(e.target.value)}
                  placeholder="Rótulo (ex: 5 pontos)"
                  aria-label="Rótulo da nova estimativa"
                />
              </div>
              <div className="catalog-add-footer">
                <span className="settings-card-sub">
                  Aparece no modal, backlog e criação.
                </span>
                <button type="submit" className="primary-btn add-member-btn">
                  <PlusIcon size={13} />
                  <span>Adicionar</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : (
      <>
      <div className="settings-layout">
        {/* Column 1: Project Identity + Backup stacked snugly */}
        <div className="settings-stack-col">
          {/* 1. Project Identity */}
          <section className="panel-card settings-card">
          <div className="settings-card-head">
            <div>
              <h3 className="panel-section-heading">Identidade do projeto</h3>
              <p className="settings-card-sub">
                Alterações refletem imediatamente na barra lateral e no topo.
              </p>
            </div>
            <span className="project-badge">{project.shortCode || "KR"}</span>
          </div>

          <div className="settings-identity-grid">
            <label className="drawer-field">
              <span>Nome do projeto</span>
              <input
                type="text"
                value={project.name}
                onChange={(e) => onUpdateProject({ name: e.target.value })}
                placeholder="Ex: Core Platform API"
              />
            </label>

            <label className="drawer-field">
              <span>Sigla do ícone</span>
              <input
                type="text"
                maxLength={3}
                value={project.shortCode}
                onChange={(e) =>
                  onUpdateProject({
                    shortCode: e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, ""),
                  })
                }
                placeholder="TS"
              />
            </label>

            <label className="drawer-field">
              <span>Categoria / Domínio</span>
              <select
                value={
                  CATEGORY_PRESETS.includes(project.category)
                    ? project.category
                    : CATEGORY_PRESETS[0]
                }
                onChange={(e) => onUpdateProject({ category: e.target.value })}
              >
                {CATEGORY_PRESETS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="settings-linked-bar">
            <div className="settings-linked-meta">
              <span className="badge-subtle">
                Prefixo: <strong>{prefix}</strong>
              </span>
              <span className="badge-subtle">
                GitHub:{" "}
                <strong>{repoConnected ? repo : "Desconectado"}</strong>
              </span>
            </div>
            <button
              type="button"
              className="settings-link-btn"
              onClick={onNavigateAutomations}
            >
              <span>Gerenciar em Automações &amp; GitHub</span>
              <ArrowRightIcon size={12} />
            </button>
          </div>
        </section>

          {/* 4. Backup & Session Data */}
          <section className="panel-card settings-card">
            <div>
              <h3 className="panel-section-heading">Backup e dados da sessão</h3>
              <p className="panel-muted-text">
                Exporte todo o projeto (colunas, tarefas, equipe, regras de
                automação e refinamento) para um arquivo JSON ou restaure um
                backup anterior.
              </p>
            </div>

            <div className="backup-actions-row">
              <button
                type="button"
                className="primary-btn"
                onClick={handleExportClick}
              >
                Exportar backup (.json)
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                Importar backup (.json)
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden-file-input"
                onChange={handleFileChange}
              />

              <button
                type="button"
                className="secondary-btn repo-disconnect-btn"
                onClick={() => {
                  onResetSession();
                  setBackupStatus({
                    kind: "ok",
                    text: "Dados iniciais restaurados com sucesso.",
                  });
                }}
              >
                Restaurar dados iniciais
              </button>
            </div>

            {backupStatus && (
              <div
                className={`backup-status-msg ${
                  backupStatus.kind === "ok"
                    ? "backup-status-ok"
                    : "backup-status-err"
                }`}
              >
                {backupStatus.text}
              </div>
            )}
          </section>
        </div>

        {/* 2. Refinement Gate Configuration */}
        <section className="panel-card settings-card">
          <div className="settings-card-head">
            <div>
              <h3 className="panel-section-heading">
                Trava de refinamento do Backlog
              </h3>
              <p className="settings-card-sub">
                Exige que uma demanda cumpra os critérios marcados antes de
                subir do Backlog para A Fazer.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={refinementConfig.enabled}
              aria-label="Ativar trava de refinamento"
              className={`toggle-switch${
                refinementConfig.enabled ? " toggle-switch-on" : ""
              }`}
              onClick={() =>
                onUpdateRefinement({ enabled: !refinementConfig.enabled })
              }
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div
            className={`refinement-criteria-list${
              refinementConfig.enabled ? "" : " is-disabled"
            }`}
          >
            {refinementCriteria.map((item) => {
              const checked = refinementConfig[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!refinementConfig.enabled}
                  className={`criteria-toggle-row${checked ? " is-checked" : ""}`}
                  onClick={() =>
                    onUpdateRefinement({ [item.key]: !checked })
                  }
                >
                  <span className="checklist-box">
                    {checked && <CheckIcon size={11} />}
                  </span>
                  <div className="criteria-text">
                    <span className="criteria-label">{item.label}</span>
                    <span className="criteria-hint">{item.hint}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Team Management */}
        <section className="panel-card settings-card">
          <div className="settings-card-head">
            <div>
              <h3 className="panel-section-heading">
                Membros da equipe ({assignees.length})
              </h3>
              <p className="settings-card-sub">
                Membros aparecem nos filtros, cards, Visão em Lista e Backlog.
              </p>
            </div>
          </div>

          <div className="members-list">
            {assignees.map((member) => {
              const assignedCount = tasks.filter(
                (t) => t.assigneeId === member.id,
              ).length;
              return (
                <div key={member.id} className="member-manage-row">
                  <div className="member-row">
                    <span className="sidebar-avatar">{member.initials}</span>
                    <div>
                      <div className="member-name">
                        {member.name}
                        {member.githubUsername && (
                          <span className="member-gh-tag">
                            @{member.githubUsername}
                          </span>
                        )}
                      </div>
                      <div className="member-role">{member.role}</div>
                    </div>
                  </div>
                  <div className="member-row-actions">
                    <button
                      type="button"
                      className={`collab-pill${
                        member.isRepoCollaborator
                          ? " collab-pill-yes"
                          : " collab-pill-no"
                      }`}
                      title="Clique para alternar permissão de colaborador no repositório GitHub"
                      onClick={() =>
                        onUpdateAssignee(member.id, {
                          isRepoCollaborator: !member.isRepoCollaborator,
                        })
                      }
                    >
                      {member.isRepoCollaborator ? "Colaborador" : "Sem push"}
                    </button>
                    <span className="badge-subtle">
                      {assignedCount}{" "}
                      {assignedCount === 1 ? "tarefa" : "tarefas"}
                    </span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      disabled={assignees.length <= 1}
                      title={
                        assignees.length <= 1
                          ? "A equipe precisa de pelo menos 1 membro"
                          : `Remover ${member.name}`
                      }
                      aria-label={`Remover ${member.name}`}
                      onClick={() => onRemoveAssignee(member.id)}
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form className="add-member-form add-member-form-ext" onSubmit={handleAddMemberSubmit}>
            <input
              type="text"
              required
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Nome completo"
              aria-label="Nome do novo membro"
            />
            <input
              type="text"
              value={newMemberRole}
              onChange={(e) => setNewMemberRole(e.target.value)}
              placeholder="Cargo"
              aria-label="Cargo do novo membro"
            />
            <input
              type="text"
              value={newMemberGithub}
              onChange={(e) => setNewMemberGithub(e.target.value)}
              placeholder="@github"
              aria-label="Usuário GitHub do novo membro"
            />
            <div className="add-member-bottom">
              <button
                type="button"
                className={`match-pill${newMemberCollab ? " is-on" : ""}`}
                onClick={() => setNewMemberCollab((v) => !v)}
              >
                {newMemberCollab && <CheckIcon size={11} />}
                <span>Colaborador no repositório</span>
              </button>
              <button type="submit" className="primary-btn add-member-btn">
                <PlusIcon size={13} />
                <span>Adicionar</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Optional Cycles / Sprints Management Card */}
      <section className="panel-card settings-card settings-cycles-card">
        <div className="settings-card-head">
          <div>
            <h3 className="panel-section-heading">
              Ciclos / Sprints (opcional)
            </h3>
            <p className="settings-card-sub">
              Organize demandas em sprints com datas e acompanhe o progresso nas
              Métricas e nos filtros. Desative se preferir Kanban contínuo.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={cyclesEnabled}
            aria-label="Ativar ou desativar ciclos e sprints"
            className={`toggle-switch${cyclesEnabled ? " toggle-switch-on" : ""}`}
            onClick={onToggleCyclesEnabled}
          >
            <span className="toggle-thumb" />
          </button>
        </div>

        <div className={cyclesEnabled ? "cycles-manage-body" : "cycles-manage-body is-disabled"}>
          <div className="cycles-list">
            {cycles.map((cycle) => {
              const count = tasks.filter((t) => t.cycleId === cycle.id).length;
              const isEditing = editingCycleId === cycle.id;

              if (isEditing) {
                return (
                  <form
                    key={cycle.id}
                    className="cycle-edit-row"
                    onSubmit={saveEditCycle}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setEditingCycleId(null);
                    }}
                  >
                    <input
                      type="text"
                      required
                      autoFocus
                      value={editCycleName}
                      onChange={(e) => setEditCycleName(e.target.value)}
                      placeholder="Nome do ciclo"
                      aria-label="Editar nome do ciclo"
                    />
                    <input
                      type="date"
                      value={editCycleStart}
                      onChange={(e) => setEditCycleStart(e.target.value)}
                      aria-label="Editar data de início"
                    />
                    <input
                      type="date"
                      value={editCycleEnd}
                      onChange={(e) => setEditCycleEnd(e.target.value)}
                      aria-label="Editar data de término"
                    />
                    <select
                      value={editCycleStatus}
                      onChange={(e) =>
                        setEditCycleStatus(e.target.value as Cycle["status"])
                      }
                      aria-label="Editar status do ciclo"
                    >
                      <option value="active">Ativo</option>
                      <option value="upcoming">Próximo</option>
                      <option value="completed">Concluído</option>
                    </select>
                    <div className="cycle-edit-actions">
                      <button
                        type="submit"
                        className="primary-btn credential-btn"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        className="secondary-btn credential-btn"
                        onClick={() => setEditingCycleId(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <div key={cycle.id} className="cycle-manage-row">
                  <div className="cycle-manage-info">
                    <strong>{cycle.name}</strong>
                    <span className="cycle-dates-label">
                      {formatDueDateLabel(cycle.startDate)} →{" "}
                      {formatDueDateLabel(cycle.endDate)}
                    </span>
                    <span
                      className={`cycle-status-pill cycle-status-${cycle.status}`}
                    >
                      {cycle.status === "active"
                        ? "Ativo"
                        : cycle.status === "completed"
                          ? "Concluído"
                          : "Próximo"}
                    </span>
                  </div>

                  <div className="member-row-actions">
                    <span className="badge-subtle">
                      {count} {count === 1 ? "tarefa" : "tarefas"}
                    </span>
                    {cycle.status !== "active" && (
                      <button
                        type="button"
                        className="secondary-btn credential-btn"
                        disabled={!cyclesEnabled}
                        onClick={() => onSetActiveCycle(cycle.id)}
                      >
                        Tornar ativo
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={!cyclesEnabled}
                      title={`Editar ${cycle.name}`}
                      aria-label={`Editar ${cycle.name}`}
                      onClick={() => startEditCycle(cycle)}
                    >
                      <EditIcon size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      disabled={!cyclesEnabled}
                      title={`Remover ${cycle.name}`}
                      aria-label={`Remover ${cycle.name}`}
                      onClick={() => onDeleteCycle(cycle.id)}
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </div>
              );
            })}

            {cycles.length === 0 && (
              <div className="list-empty">
                Nenhum ciclo criado. Adicione sua primeira sprint abaixo.
              </div>
            )}
          </div>

          <form className="add-cycle-form" onSubmit={handleAddCycleSubmit}>
            <input
              type="text"
              required
              disabled={!cyclesEnabled}
              value={newCycleName}
              onChange={(e) => setNewCycleName(e.target.value)}
              placeholder="Nome do ciclo (ex: Sprint 14)"
              aria-label="Nome do novo ciclo"
            />
            <input
              type="date"
              disabled={!cyclesEnabled}
              value={newCycleStart}
              onChange={(e) => setNewCycleStart(e.target.value)}
              aria-label="Data de início do ciclo"
            />
            <input
              type="date"
              disabled={!cyclesEnabled}
              value={newCycleEnd}
              onChange={(e) => setNewCycleEnd(e.target.value)}
              aria-label="Data de término do ciclo"
            />
            <button
              type="submit"
              className="primary-btn add-member-btn"
              disabled={!cyclesEnabled}
            >
              <PlusIcon size={13} />
              <span>Criar ciclo</span>
            </button>
          </form>
        </div>
      </section>
      </>
      )}
    </div>
  );
}
