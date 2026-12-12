import { Fragment, useMemo, useState } from "react";
import type {
  AdminAuditEntry,
  Assignee,
  ProjectInfo,
  Task,
} from "../types/kanban";
import { PROJECT_GRADIENTS } from "../data/initial-data";
import {
  ArrowRightIcon,
  GithubIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "./icons";
import { UserAvatar } from "./user-avatar";

type AdminTab = "overview" | "projects" | "users" | "integrations" | "audit";

interface AdminPanelProps {
  projects: ProjectInfo[];
  tasksByProject: Record<string, Task[]>;
  assignees: Assignee[];
  currentUser: Assignee;
  auditLogs: AdminAuditEntry[];
  onOpenProject: (projectId: string) => void;
  onCreateProject: (project: ProjectInfo) => void;
  onUpdateProject: (projectId: string, patch: Partial<ProjectInfo>) => void;
  onDeleteProject: (projectId: string) => void;
  onAddUser: (member: Assignee) => void;
  onUpdateUser: (memberId: string, patch: Partial<Assignee>) => void;
  onRemoveUser: (memberId: string) => void;
  onClearAuditLogs: () => void;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AUDIT_CATEGORY_LABEL: Record<AdminAuditEntry["category"], string> = {
  project: "Projeto",
  user: "Usuário",
  integration: "Integração",
  system: "Sistema",
};

export function AdminPanel({
  projects,
  tasksByProject,
  assignees,
  currentUser,
  auditLogs,
  onOpenProject,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onAddUser,
  onUpdateUser,
  onRemoveUser,
  onClearAuditLogs,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Projects state
  const [projectSearch, setProjectSearch] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    null,
  );
  const [newProjName, setNewProjName] = useState("");
  const [newProjPrefix, setNewProjPrefix] = useState("");
  const [newProjCategory, setNewProjCategory] = useState("Desenvolvimento");
  const [newProjRepo, setNewProjRepo] = useState("");

  // Users state
  const [userSearch, setUserSearch] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState("");
  const [newUserAdmin, setNewUserAdmin] = useState(false);
  const [newUserCollab, setNewUserCollab] = useState(true);

  const stats = useMemo(() => {
    let totalTasks = 0;
    let doneTasks = 0;
    let openPrs = 0;
    for (const list of Object.values(tasksByProject)) {
      totalTasks += list.length;
      for (const t of list) {
        if (t.columnId === "done") doneTasks += 1;
        if (t.pr && t.pr.status === "open") openPrs += 1;
      }
    }
    const activeUsers = assignees.filter((u) => u.active !== false).length;
    const adminCount = assignees.filter((u) => u.isAdmin).length;
    const activeWebhooks = projects.filter((p) => p.webhookActive).length;
    return {
      totalTasks,
      doneTasks,
      openTasks: totalTasks - doneTasks,
      openPrs,
      activeUsers,
      adminCount,
      activeWebhooks,
    };
  }, [tasksByProject, assignees, projects]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.prefix.toLowerCase().includes(q) ||
        p.repo.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [projects, projectSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return assignees;
    return assignees.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.githubUsername ?? "").toLowerCase().includes(q),
    );
  }, [assignees, userSearch]);

  function handleCreateProjectSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = newProjName.trim();
    if (!name) return;
    const prefix =
      newProjPrefix
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6) ||
      name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 3) ||
      "PRJ";
    const slug =
      name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `projeto-${Date.now()}`;
    const id = projects.some((p) => p.id === slug)
      ? `${slug}-${Date.now().toString().slice(-3)}`
      : slug;
    const gradient =
      PROJECT_GRADIENTS[projects.length % PROJECT_GRADIENTS.length].value;
    onCreateProject({
      id,
      name,
      shortCode: prefix.slice(0, 2),
      prefix,
      category: newProjCategory,
      repo: newProjRepo.trim() || `kroma-labs/${slug}`,
      webhookActive: true,
      accentGradient: gradient,
    });
    setNewProjName("");
    setNewProjPrefix("");
    setNewProjRepo("");
    setCreatingProject(false);
  }

  function handleCreateUserSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = newUserName.trim();
    if (!name) return;
    const id = `u-${Date.now().toString().slice(-5)}`;
    onAddUser({
      id,
      name,
      initials: computeInitials(name),
      role: newUserRole.trim() || "Software Engineer",
      isRepoCollaborator: newUserCollab,
      isAdmin: newUserAdmin,
      active: true,
      projectIds: projects[0] ? [projects[0].id] : [],
    });
    setNewUserName("");
    setNewUserRole("");
    setNewUserAdmin(false);
    setNewUserCollab(true);
    setCreatingUser(false);
  }

  function toggleUserProjectAccess(user: Assignee, projectId: string) {
    const current = user.projectIds ?? [];
    const next = current.includes(projectId)
      ? current.filter((id) => id !== projectId)
      : [...current, projectId];
    onUpdateUser(user.id, { projectIds: next });
  }

  const pageMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: "Visão Geral",
      subtitle:
        "Indicadores consolidados de projetos, equipe, demandas e saúde das integrações.",
    },
    projects: {
      title: "Projetos",
      subtitle:
        "Gerencie todos os espaços da organização, repositórios vinculados e controle de acesso.",
    },
    users: {
      title: "Usuários & Permissões",
      subtitle:
        "Administre membros, perfis de acesso, status da conta e participação em projetos.",
    },
    integrations: {
      title: "Integrações GitHub",
      subtitle:
        "Monitore os repositórios conectados via GitHub App e o status dos webhooks.",
    },
    audit: {
      title: "Auditoria",
      subtitle:
        "Histórico cronológico de alterações administrativas realizadas na organização.",
    },
  };

  return (
    <div className="secondary-view-wrap">
      <nav
        className="settings-page-tabs"
        role="tablist"
        aria-label="Páginas do painel administrativo"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          className={`settings-page-tab${activeTab === "overview" ? " is-active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          Visão Geral
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "projects"}
          className={`settings-page-tab${activeTab === "projects" ? " is-active" : ""}`}
          onClick={() => setActiveTab("projects")}
        >
          Projetos ({projects.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "users"}
          className={`settings-page-tab${activeTab === "users" ? " is-active" : ""}`}
          onClick={() => setActiveTab("users")}
        >
          Usuários &amp; Permissões ({assignees.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "integrations"}
          className={`settings-page-tab${activeTab === "integrations" ? " is-active" : ""}`}
          onClick={() => setActiveTab("integrations")}
        >
          Integrações GitHub
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "audit"}
          className={`settings-page-tab${activeTab === "audit" ? " is-active" : ""}`}
          onClick={() => setActiveTab("audit")}
        >
          Auditoria
        </button>
      </nav>

      <div className="board-subheader">
              <div>
                <h1>{pageMeta[activeTab].title}</h1>
                <p>{pageMeta[activeTab].subtitle}</p>
              </div>
              {activeTab === "projects" && (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setCreatingProject((v) => !v)}
                >
                  <PlusIcon size={13} />
                  <span>{creatingProject ? "Cancelar" : "Novo projeto"}</span>
                </button>
              )}
              {activeTab === "users" && (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setCreatingUser((v) => !v)}
                >
                  <PlusIcon size={13} />
                  <span>{creatingUser ? "Cancelar" : "Novo usuário"}</span>
                </button>
              )}
              {activeTab === "audit" && auditLogs.length > 0 && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={onClearAuditLogs}
                >
                  Limpar auditoria
                </button>
              )}
            </div>

            {/* PAGE 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="admin-overview-stack">
                <div className="metrics-kpi-grid">
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">Projetos ativos</span>
                    <strong className="metric-kpi-value">
                      {projects.length}
                    </strong>
                    <span className="metric-kpi-sub">
                      {stats.activeWebhooks} com webhook ativo
                    </span>
                  </div>
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">Usuários ativos</span>
                    <strong className="metric-kpi-value">
                      {stats.activeUsers}
                    </strong>
                    <span className="metric-kpi-sub">
                      {stats.adminCount}{" "}
                      {stats.adminCount === 1
                        ? "administrador"
                        : "administradores"}
                    </span>
                  </div>
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">Demandas globais</span>
                    <strong className="metric-kpi-value">
                      {stats.totalTasks}
                    </strong>
                    <span className="metric-kpi-sub">
                      {stats.openTasks} em aberto · {stats.doneTasks} concluídas
                    </span>
                  </div>
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">
                      Pull Requests abertos
                    </span>
                    <strong className="metric-kpi-value">
                      {stats.openPrs}
                    </strong>
                    <span className="metric-kpi-sub">
                      Aguardando revisão ou merge
                    </span>
                  </div>
                </div>

                <div className="admin-two-col">
                  <section className="panel-card admin-table-card">
                    <div className="admin-table-head-bar">
                      <h3>Projetos da organização</h3>
                      <button
                        type="button"
                        className="secondary-btn credential-btn"
                        onClick={() => setActiveTab("projects")}
                      >
                        Ver todos
                      </button>
                    </div>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Projeto</th>
                            <th>Demandas</th>
                            <th>Webhook</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {projects.map((proj) => {
                            const list = tasksByProject[proj.id] ?? [];
                            const done = list.filter(
                              (t) => t.columnId === "done",
                            ).length;
                            return (
                              <tr key={proj.id}>
                                <td>
                                  <div className="admin-cell-entity">
                                    <span
                                      className="admin-proj-dot"
                                      style={{
                                        background:
                                          proj.accentGradient ??
                                          PROJECT_GRADIENTS[0].value,
                                      }}
                                    >
                                      {proj.shortCode}
                                    </span>
                                    <div>
                                      <strong>{proj.name}</strong>
                                      <div className="admin-row-sub">
                                        {proj.repo}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <span className="admin-cell-num">
                                    {done}/{list.length}
                                  </span>
                                </td>
                                <td>
                                  <span
                                    className={`admin-status-dot${proj.webhookActive ? " is-ok" : ""}`}
                                  >
                                    {proj.webhookActive ? "Ativo" : "Pausado"}
                                  </span>
                                </td>
                                <td className="admin-cell-right">
                                  <button
                                    type="button"
                                    className="secondary-btn credential-btn"
                                    onClick={() => onOpenProject(proj.id)}
                                  >
                                    <span>Abrir</span>
                                    <ArrowRightIcon size={12} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="panel-card admin-table-card">
                    <div className="admin-table-head-bar">
                      <h3>Atividade administrativa recente</h3>
                      <button
                        type="button"
                        className="secondary-btn credential-btn"
                        onClick={() => setActiveTab("audit")}
                      >
                        Auditoria
                      </button>
                    </div>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Ação</th>
                            <th>Alvo</th>
                            <th className="admin-cell-right">Quando</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.slice(0, 5).map((entry) => (
                            <tr key={entry.id}>
                              <td>
                                <strong>{entry.action}</strong>
                                <div className="admin-row-sub">
                                  {entry.actorName}
                                </div>
                              </td>
                              <td>{entry.target}</td>
                              <td className="admin-cell-right admin-cell-muted">
                                {entry.timestamp}
                              </td>
                            </tr>
                          ))}
                          {auditLogs.length === 0 && (
                            <tr>
                              <td colSpan={3} className="admin-table-empty">
                                Nenhuma ação registrada.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* PAGE 2: PROJECTS TABLE */}
            {activeTab === "projects" && (
              <div className="admin-section-stack">
                {creatingProject && (
                  <form
                    className="panel-card admin-inline-form"
                    onSubmit={handleCreateProjectSubmit}
                  >
                    <div className="admin-form-grid">
                      <label className="drawer-field">
                        <span>Nome do projeto</span>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={newProjName}
                          onChange={(e) => setNewProjName(e.target.value)}
                          placeholder="Ex: Billing Engine"
                        />
                      </label>
                      <label className="drawer-field">
                        <span>Prefixo</span>
                        <input
                          type="text"
                          maxLength={6}
                          value={newProjPrefix}
                          onChange={(e) => setNewProjPrefix(e.target.value)}
                          placeholder="Ex: BIL"
                        />
                      </label>
                      <label className="drawer-field">
                        <span>Categoria</span>
                        <select
                          value={newProjCategory}
                          onChange={(e) => setNewProjCategory(e.target.value)}
                        >
                          <option value="Desenvolvimento">
                            Desenvolvimento
                          </option>
                          <option value="Produto">Produto</option>
                          <option value="Infraestrutura">Infraestrutura</option>
                          <option value="Dados & IA">Dados &amp; IA</option>
                          <option value="Operações">Operações</option>
                        </select>
                      </label>
                      <label className="drawer-field">
                        <span>Repositório GitHub</span>
                        <input
                          type="text"
                          value={newProjRepo}
                          onChange={(e) => setNewProjRepo(e.target.value)}
                          placeholder="kroma-labs/billing-engine"
                        />
                      </label>
                    </div>
                    <div className="account-form-footer">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setCreatingProject(false)}
                      >
                        Cancelar
                      </button>
                      <button type="submit" className="primary-btn">
                        Criar projeto
                      </button>
                    </div>
                  </form>
                )}

                <div className="admin-search-bar">
                  <SearchIcon size={14} className="control-icon" />
                  <input
                    type="text"
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    placeholder="Buscar projeto por nome, prefixo ou repositório..."
                  />
                </div>

                <section className="panel-card admin-table-card">
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Projeto</th>
                          <th>Repositório</th>
                          <th>Demandas</th>
                          <th>Participantes</th>
                          <th className="admin-cell-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProjects.map((proj) => {
                          const count = (tasksByProject[proj.id] ?? []).length;
                          const membersCount = assignees.filter(
                            (u) =>
                              u.isAdmin ||
                              (u.projectIds ?? []).includes(proj.id),
                          ).length;
                          const isExpanded = expandedProjectId === proj.id;
                          return (
                            <Fragment key={proj.id}>
                              <tr>
                                <td>
                                  <div className="admin-cell-entity">
                                    <span
                                      className="admin-proj-dot"
                                      style={{
                                        background:
                                          proj.accentGradient ??
                                          PROJECT_GRADIENTS[0].value,
                                      }}
                                    >
                                      {proj.shortCode}
                                    </span>
                                    <div>
                                      <div className="admin-entity-title-row">
                                        <strong>{proj.name}</strong>
                                        <code className="catalog-code">
                                          {proj.prefix}
                                        </code>
                                      </div>
                                      <div className="admin-row-sub">
                                        {proj.category}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="admin-cell-muted">
                                  {proj.repo}
                                </td>
                                <td>{count}</td>
                                <td>
                                  <button
                                    type="button"
                                    className="secondary-btn credential-btn"
                                    onClick={() =>
                                      setExpandedProjectId(
                                        isExpanded ? null : proj.id,
                                      )
                                    }
                                  >
                                    {membersCount} acessos
                                  </button>
                                </td>
                                <td className="admin-cell-right">
                                  <div className="admin-row-actions">
                                    <button
                                      type="button"
                                      className="secondary-btn credential-btn"
                                      onClick={() => onOpenProject(proj.id)}
                                    >
                                      <span>Abrir</span>
                                      <ArrowRightIcon size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-btn danger-icon-btn"
                                      disabled={projects.length <= 1}
                                      title="Excluir projeto"
                                      onClick={() => onDeleteProject(proj.id)}
                                    >
                                      <TrashIcon size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr className="admin-expand-row">
                                  <td colSpan={5}>
                                    <div className="admin-access-strip">
                                      <span className="admin-access-label">
                                        Controle de acesso para {proj.name}:
                                      </span>
                                      <div className="admin-access-pills">
                                        {assignees.map((u) => {
                                          const hasAccess =
                                            u.isAdmin ||
                                            (u.projectIds ?? []).includes(
                                              proj.id,
                                            );
                                          return (
                                            <button
                                              key={u.id}
                                              type="button"
                                              disabled={Boolean(u.isAdmin)}
                                              className={`admin-access-pill${hasAccess ? " is-active" : ""}`}
                                              onClick={() =>
                                                toggleUserProjectAccess(
                                                  u,
                                                  proj.id,
                                                )
                                              }
                                            >
                                              <span>{u.name}</span>
                                              {u.isAdmin && (
                                                <span className="admin-mini-tag">
                                                  Admin
                                                </span>
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* PAGE 3: USERS TABLE */}
            {activeTab === "users" && (
              <div className="admin-section-stack">
                {creatingUser && (
                  <form
                    className="panel-card admin-inline-form"
                    onSubmit={handleCreateUserSubmit}
                  >
                    <div className="admin-form-grid">
                      <label className="drawer-field">
                        <span>Nome completo</span>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          placeholder="Ex: Lucas Ferreira"
                        />
                      </label>
                      <label className="drawer-field">
                        <span>Cargo</span>
                        <input
                          type="text"
                          value={newUserRole}
                          onChange={(e) => setNewUserRole(e.target.value)}
                          placeholder="Ex: Backend Engineer"
                        />
                      </label>
                      <div className="admin-form-toggles">
                        <label className="pr-check-row">
                          <input
                            type="checkbox"
                            checked={newUserAdmin}
                            onChange={(e) => setNewUserAdmin(e.target.checked)}
                          />
                          <span>Administrador</span>
                        </label>
                        <label className="pr-check-row">
                          <input
                            type="checkbox"
                            checked={newUserCollab}
                            onChange={(e) => setNewUserCollab(e.target.checked)}
                          />
                          <span>Colaborador GitHub</span>
                        </label>
                      </div>
                    </div>
                    <div className="account-form-footer">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setCreatingUser(false)}
                      >
                        Cancelar
                      </button>
                      <button type="submit" className="primary-btn">
                        Cadastrar usuário
                      </button>
                    </div>
                  </form>
                )}

                <div className="admin-search-bar">
                  <SearchIcon size={14} className="control-icon" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Buscar usuário por nome, cargo ou @github..."
                  />
                </div>

                <section className="panel-card admin-table-card">
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Usuário</th>
                          <th>GitHub</th>
                          <th>Perfil</th>
                          <th>Push Repo</th>
                          <th>Projetos</th>
                          <th className="admin-cell-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((user) => {
                          const isActive = user.active !== false;
                          const isSelf = user.id === currentUser.id;
                          const projCount = user.isAdmin
                            ? projects.length
                            : (user.projectIds ?? []).length;
                          const isExpanded = expandedUserId === user.id;
                          return (
                            <Fragment key={user.id}>
                              <tr className={!isActive ? "is-inactive" : ""}>
                                <td>
                                  <div className="admin-cell-entity">
                                    <UserAvatar user={user} />
                                    <div>
                                      <strong>{user.name}</strong>
                                      <div className="admin-row-sub">
                                        {user.role}
                                        {!isActive ? " · Inativo" : ""}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="admin-cell-muted">
                                  {user.githubUsername ? (
                                    <code className="catalog-code">
                                      @{user.githubUsername}
                                    </code>
                                  ) : (
                                    <span>Não vinculado</span>
                                  )}
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className={`collab-badge-btn${user.isAdmin ? " is-collab" : ""}`}
                                    disabled={isSelf && Boolean(user.isAdmin)}
                                    onClick={() =>
                                      onUpdateUser(user.id, {
                                        isAdmin: !user.isAdmin,
                                      })
                                    }
                                  >
                                    {user.isAdmin ? "Admin" : "Membro"}
                                  </button>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className={`collab-badge-btn${user.isRepoCollaborator ? " is-collab" : ""}`}
                                    onClick={() =>
                                      onUpdateUser(user.id, {
                                        isRepoCollaborator:
                                          !user.isRepoCollaborator,
                                      })
                                    }
                                  >
                                    {user.isRepoCollaborator
                                      ? "Colaborador"
                                      : "Sem push"}
                                  </button>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="secondary-btn credential-btn"
                                    onClick={() =>
                                      setExpandedUserId(
                                        isExpanded ? null : user.id,
                                      )
                                    }
                                  >
                                    {projCount} projetos
                                  </button>
                                </td>
                                <td className="admin-cell-right">
                                  <div className="admin-row-actions">
                                    <button
                                      type="button"
                                      className="secondary-btn credential-btn"
                                      disabled={isSelf}
                                      onClick={() =>
                                        onUpdateUser(user.id, {
                                          active: !isActive,
                                        })
                                      }
                                    >
                                      {isActive ? "Desativar" : "Ativar"}
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-btn danger-icon-btn"
                                      disabled={assignees.length <= 1 || isSelf}
                                      title="Remover usuário"
                                      onClick={() => onRemoveUser(user.id)}
                                    >
                                      <TrashIcon size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr className="admin-expand-row">
                                  <td colSpan={6}>
                                    <div className="admin-access-strip">
                                      <span className="admin-access-label">
                                        Projetos liberados para {user.name}:
                                      </span>
                                      <div className="admin-access-pills">
                                        {projects.map((proj) => {
                                          const hasAccess =
                                            user.isAdmin ||
                                            (user.projectIds ?? []).includes(
                                              proj.id,
                                            );
                                          return (
                                            <button
                                              key={proj.id}
                                              type="button"
                                              disabled={Boolean(user.isAdmin)}
                                              className={`admin-access-pill${hasAccess ? " is-active" : ""}`}
                                              onClick={() =>
                                                toggleUserProjectAccess(
                                                  user,
                                                  proj.id,
                                                )
                                              }
                                            >
                                              {proj.name}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* PAGE 4: INTEGRATIONS */}
            {activeTab === "integrations" && (
              <section className="panel-card admin-table-card">
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Repositório GitHub</th>
                        <th>Projeto</th>
                        <th>Status do Webhook</th>
                        <th className="admin-cell-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map((proj) => (
                        <tr key={proj.id}>
                          <td>
                            <div className="admin-cell-entity">
                              <GithubIcon size={15} />
                              <strong>{proj.repo}</strong>
                            </div>
                          </td>
                          <td>
                            {proj.name}{" "}
                            <code className="catalog-code">{proj.prefix}</code>
                          </td>
                          <td>
                            <span
                              className={`admin-status-dot${proj.webhookActive ? " is-ok" : ""}`}
                            >
                              {proj.webhookActive ? "Webhook ativo" : "Pausado"}
                            </span>
                          </td>
                          <td className="admin-cell-right">
                            <button
                              type="button"
                              className="secondary-btn credential-btn"
                              onClick={() =>
                                onUpdateProject(proj.id, {
                                  webhookActive: !proj.webhookActive,
                                })
                              }
                            >
                              {proj.webhookActive ? "Pausar" : "Ativar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* PAGE 5: AUDIT LOG */}
            {activeTab === "audit" && (
              <section className="panel-card admin-table-card">
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Data / Hora</th>
                        <th>Administrador</th>
                        <th>Ação</th>
                        <th>Alvo</th>
                        <th>Categoria</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((entry) => (
                        <tr key={entry.id}>
                          <td className="admin-cell-muted">
                            {entry.timestamp}
                          </td>
                          <td>
                            <strong>{entry.actorName}</strong>
                          </td>
                          <td>{entry.action}</td>
                          <td className="admin-cell-muted">{entry.target}</td>
                          <td>
                            <span className="catalog-level-pill">
                              {AUDIT_CATEGORY_LABEL[entry.category]}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="admin-table-empty">
                            Nenhuma ação administrativa registrada.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
    </div>
  );
}
