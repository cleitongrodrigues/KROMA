import { useEffect, useRef, useState } from "react";
import type { Assignee, ProjectInfo } from "../types/kanban";
import { PROJECT_GRADIENTS } from "../data/initial-data";
import {
  BrandLogoIcon,
  ChevronDownIcon,
  CloseIcon,
  EditIcon,
  LogOutIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  TrashIcon,
} from "./icons";

const CATEGORY_OPTIONS = [
  "Desenvolvimento",
  "Produto",
  "Infraestrutura",
  "Operações",
  "Dados & IA",
  "Design",
];

interface ProjectSelectorProps {
  projects: ProjectInfo[];
  taskCountsByProject: Record<string, number>;
  assignees: Assignee[];
  currentUser: Assignee;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onSelectUser: (userId: string) => void;
  onLogout: () => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (project: ProjectInfo) => void;
  onUpdateProject: (projectId: string, patch: Partial<ProjectInfo>) => void;
  onDeleteProject: (projectId: string) => void;
}

export function ProjectSelectorScreen({
  projects,
  taskCountsByProject,
  assignees,
  currentUser,
  theme,
  onToggleTheme,
  onSelectUser,
  onLogout,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
}: ProjectSelectorProps) {
  const [manageMode, setManageMode] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  // Create / Edit Project Modal
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    function handleMouseDown(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setUserMenuOpen(false);
    }
    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!modalMode) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeModal();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalMode]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formShortCode, setFormShortCode] = useState("");
  const [formPrefix, setFormPrefix] = useState("");
  const [formCategory, setFormCategory] = useState(CATEGORY_OPTIONS[0]);
  const [formGradient, setFormGradient] = useState(PROJECT_GRADIENTS[0].value);

  function openCreateModal() {
    setModalMode("create");
    setEditingProjectId(null);
    setFormName("");
    setFormShortCode("");
    setFormPrefix("");
    setFormCategory(CATEGORY_OPTIONS[0]);
    setFormGradient(
      PROJECT_GRADIENTS[projects.length % PROJECT_GRADIENTS.length].value,
    );
  }

  function openEditModal(project: ProjectInfo) {
    setModalMode("edit");
    setEditingProjectId(project.id);
    setFormName(project.name);
    setFormShortCode(project.shortCode);
    setFormPrefix(project.prefix);
    setFormCategory(project.category);
    setFormGradient(project.accentGradient ?? PROJECT_GRADIENTS[0].value);
  }

  function closeModal() {
    setModalMode(null);
    setEditingProjectId(null);
  }

  function deriveShortCode(name: string) {
    const words = name
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return name.trim().slice(0, 2).toUpperCase() || "PR";
  }

  function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    const name = formName.trim();
    if (!name) return;

    const shortCode =
      formShortCode
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 3) || deriveShortCode(name);

    const prefix =
      formPrefix
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6) || shortCode.padEnd(3, "X").slice(0, 3);

    if (modalMode === "edit" && editingProjectId) {
      onUpdateProject(editingProjectId, {
        name,
        shortCode,
        prefix,
        category: formCategory,
        accentGradient: formGradient,
      });
      closeModal();
      return;
    }

    const slug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const newProject: ProjectInfo = {
      id: `${slug || "projeto"}-${Date.now()}`,
      name,
      shortCode,
      prefix,
      category: formCategory,
      repo: `kroma-labs/${slug || "projeto"}`,
      webhookActive: false,
      accentGradient: formGradient,
    };

    onCreateProject(newProject);
    closeModal();
  }

  const firstName = currentUser.name.split(" ")[0];

  return (
    <div className="project-hub">
      {/* Minimal Top Bar */}
      <header className="hub-topbar">
        <div className="sidebar-brand">
          <span className="brand-square">
            <BrandLogoIcon size={16} />
          </span>
          <span className="brand-name">KROMA</span>
        </div>

        <div className="hub-topbar-right">
          <button
            type="button"
            className="hub-icon-pill"
            onClick={onToggleTheme}
            title={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
          >
            {theme === "dark" ? <SunIcon size={14} /> : <MoonIcon size={14} />}
            <span>{theme === "dark" ? "Tema claro" : "Tema escuro"}</span>
          </button>

          <div className="hub-user-wrap" ref={userMenuRef}>
            <button
              type="button"
              className="hub-user-pill"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-expanded={userMenuOpen}
            >
              <span className="task-avatar">{currentUser.initials}</span>
              <span className="hub-user-name">{currentUser.name}</span>
              <ChevronDownIcon size={13} className="control-icon" />
            </button>

            {userMenuOpen && (
              <div className="hub-user-dropdown">
                <div className="user-switcher-title">Conta conectada</div>
                {assignees.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    className={`project-dropdown-item${
                      member.id === currentUser.id ? " is-selected" : ""
                    }`}
                    onClick={() => {
                      onSelectUser(member.id);
                      setUserMenuOpen(false);
                    }}
                  >
                    <span className="task-avatar">{member.initials}</span>
                    <span className="project-meta">
                      <span className="project-name">{member.name}</span>
                      <span className="project-category">
                        {member.githubUsername
                          ? `@${member.githubUsername}`
                          : member.role}
                      </span>
                    </span>
                  </button>
                ))}
                <div className="col-menu-divider" />
                <button
                  type="button"
                  className="col-menu-item col-menu-danger"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onLogout();
                  }}
                >
                  <LogOutIcon size={13} />
                  <span>Sair da conta</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Centered Netflix-style Project Picker Stage */}
      <main className="hub-stage">
        <div className="hub-hero">
          <h1>
            {manageMode
              ? "Gerenciar projetos"
              : "Em qual projeto você vai trabalhar?"}
          </h1>
          <p>
            {manageMode
              ? "Clique em um projeto para editar nome, cor, prefixo ou remover."
              : `Olá, ${firstName}. Escolha um projeto para abrir o quadro de demandas.`}
          </p>
        </div>

        <div className="hub-tiles-row">
          {projects.map((proj, index) => {
            const gradient =
              proj.accentGradient ??
              PROJECT_GRADIENTS[index % PROJECT_GRADIENTS.length].value;
            const taskCount = taskCountsByProject[proj.id] ?? 0;

            return (
              <button
                key={proj.id}
                type="button"
                className={`hub-tile${manageMode ? " is-managing" : ""}`}
                onClick={() =>
                  manageMode ? openEditModal(proj) : onSelectProject(proj.id)
                }
              >
                <div
                  className="hub-tile-avatar"
                  style={{ background: gradient }}
                >
                  <span className="hub-tile-monogram">{proj.shortCode}</span>
                  <span className="hub-tile-count">
                    {taskCount} {taskCount === 1 ? "tarefa" : "tarefas"}
                  </span>

                  {manageMode && (
                    <div className="hub-tile-edit-overlay">
                      <span className="hub-edit-circle">
                        <EditIcon size={18} />
                      </span>
                    </div>
                  )}
                </div>

                <span className="hub-tile-name">{proj.name}</span>
              </button>
            );
          })}

          {/* Add New Project Tile */}
          <button
            type="button"
            className="hub-tile hub-tile-add"
            onClick={openCreateModal}
          >
            <div className="hub-tile-avatar hub-tile-avatar-add">
              <span className="hub-add-circle">
                <PlusIcon size={28} />
              </span>
            </div>
            <span className="hub-tile-name">Novo projeto</span>
          </button>
        </div>

        <div className="hub-footer-actions">
          <button
            type="button"
            className={`hub-manage-btn${manageMode ? " is-active" : ""}`}
            onClick={() => setManageMode((v) => !v)}
          >
            {manageMode ? "Concluído" : "Gerenciar projetos"}
          </button>
        </div>
      </main>

      {/* Create / Edit Project Modal */}
      {modalMode && (
        <div
          className="overlay-backdrop overlay-center"
          onClick={closeModal}
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={
              modalMode === "create" ? "Criar novo projeto" : "Editar projeto"
            }
          >
            <div className="modal-header">
              <div>
                <h2>
                  {modalMode === "create" ? "Novo projeto" : "Editar projeto"}
                </h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={closeModal}
                aria-label="Fechar"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <form className="modal-form" onSubmit={handleSaveProject}>
              {/* Live Mini Tile Preview */}
              <div className="hub-modal-preview">
                <div
                  className="hub-preview-square"
                  style={{ background: formGradient }}
                >
                  {formShortCode.trim().toUpperCase() ||
                    deriveShortCode(formName || "PR")}
                </div>
                <div className="hub-preview-meta">
                  <strong>{formName.trim() || "Nome do projeto"}</strong>
                  <span>
                    {formCategory} ·{" "}
                    <code>
                      {formPrefix.trim().toUpperCase() ||
                        (formShortCode.trim().toUpperCase() || "PRJ")}
                    </code>
                  </span>
                </div>
              </div>

              <label className="drawer-field">
                <span>Nome do projeto</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Plataforma de Pagamentos"
                />
              </label>

              <div className="drawer-meta-grid">
                <label className="drawer-field">
                  <span>Sigla no card (2-3 letras)</span>
                  <input
                    type="text"
                    maxLength={3}
                    value={formShortCode}
                    onChange={(e) =>
                      setFormShortCode(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, ""),
                      )
                    }
                    placeholder="Ex: PP"
                  />
                </label>

                <label className="drawer-field">
                  <span>Prefixo das demandas</span>
                  <input
                    type="text"
                    maxLength={6}
                    value={formPrefix}
                    onChange={(e) =>
                      setFormPrefix(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, ""),
                      )
                    }
                    placeholder="Ex: PAG, CON"
                  />
                </label>
              </div>

              <label className="drawer-field">
                <span>Categoria / Domínio</span>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <div className="drawer-field">
                <span>Cor do projeto</span>
                <div className="hub-gradient-swatches">
                  {PROJECT_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className={`hub-gradient-swatch${
                        formGradient === g.value ? " is-selected" : ""
                      }`}
                      style={{ background: g.value }}
                      title={g.label}
                      aria-label={g.label}
                      onClick={() => setFormGradient(g.value)}
                    />
                  ))}
                </div>
              </div>

              <div className="modal-actions hub-modal-actions">
                {modalMode === "edit" && editingProjectId && (
                  <button
                    type="button"
                    className="secondary-btn repo-disconnect-btn"
                    disabled={projects.length <= 1}
                    title={
                      projects.length <= 1
                        ? "Mantenha pelo menos 1 projeto"
                        : "Excluir projeto"
                    }
                    onClick={() => {
                      onDeleteProject(editingProjectId);
                      closeModal();
                    }}
                  >
                    <TrashIcon size={13} />
                    <span>Excluir</span>
                  </button>
                )}

                <div className="hub-modal-actions-right">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={closeModal}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="primary-btn">
                    {modalMode === "create"
                      ? "Criar projeto"
                      : "Salvar alterações"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
