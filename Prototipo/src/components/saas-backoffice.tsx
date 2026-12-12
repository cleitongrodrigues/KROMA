import { useMemo, useState } from "react";
import type {
  SaasPlanDef,
  SaasPlanId,
  TenantAccount,
  TenantStatus,
} from "../types/kanban";
import { formatDueDateLabel } from "../utils/date";
import {
  BarChartIcon,
  BrandLogoIcon,
  LogOutIcon,
  MoonIcon,
  SearchIcon,
  SlidersIcon,
  SunIcon,
  UserCircleIcon,
} from "./icons";

type BackofficeTab = "overview" | "tenants" | "plans";

interface SaasBackofficeProps {
  tenants: TenantAccount[];
  plans: SaasPlanDef[];
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onUpdateTenant: (tenantId: string, patch: Partial<TenantAccount>) => void;
  onUpdatePlan: (planId: SaasPlanId, patch: Partial<SaasPlanDef>) => void;
  onExitBackoffice: () => void;
}

const STATUS_META: Record<
  TenantStatus,
  { label: string; className: string }
> = {
  active: { label: "Ativo", className: "saas-status-active" },
  trial: { label: "Trial", className: "saas-status-trial" },
  expiring: { label: "Vencendo", className: "saas-status-expiring" },
  suspended: { label: "Suspenso", className: "saas-status-suspended" },
};

function addDaysIso(iso: string, days: number): string {
  const base = iso && iso !== "2099-12-31" ? new Date(`${iso}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return "2027-01-15";
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

function formatBrl(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

export function SaasBackoffice({
  tenants,
  plans,
  theme,
  onToggleTheme,
  onUpdateTenant,
  onUpdatePlan,
  onExitBackoffice,
}: SaasBackofficeProps) {
  const [activeTab, setActiveTab] = useState<BackofficeTab>("overview");
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<"all" | SaasPlanId>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TenantStatus>("all");

  const stats = useMemo(() => {
    const totalMrr = tenants.reduce(
      (sum, t) => (t.status === "suspended" ? sum : sum + t.mrr),
      0,
    );
    const activeCount = tenants.filter((t) => t.status === "active").length;
    const paidCount = tenants.filter(
      (t) => t.planId !== "free" && t.status !== "suspended" && t.status !== "trial",
    ).length;
    const trialCount = tenants.filter((t) => t.status === "trial").length;
    const alertCount = tenants.filter(
      (t) => t.status === "expiring" || t.status === "suspended",
    ).length;
    const totalUsers = tenants.reduce((sum, t) => sum + t.usersCount, 0);
    return {
      totalMrr,
      activeCount,
      paidCount,
      trialCount,
      alertCount,
      totalUsers,
    };
  }, [tenants]);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      if (planFilter !== "all" && t.planId !== planFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (
        q &&
        !t.companyName.toLowerCase().includes(q) &&
        !t.ownerName.toLowerCase().includes(q) &&
        !t.ownerEmail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tenants, search, planFilter, statusFilter]);

  function handleChangePlan(tenant: TenantAccount, nextPlanId: SaasPlanId) {
    const planDef = plans.find((p) => p.id === nextPlanId);
    const nextMrr =
      tenant.status === "trial" || tenant.status === "suspended"
        ? 0
        : (planDef?.priceMonthly ?? 0);
    onUpdateTenant(tenant.id, { planId: nextPlanId, mrr: nextMrr });
  }

  function handleRenew30Days(tenant: TenantAccount) {
    const planDef = plans.find((p) => p.id === tenant.planId);
    onUpdateTenant(tenant.id, {
      expiresAt: addDaysIso(tenant.expiresAt, 30),
      status: "active",
      mrr: planDef?.priceMonthly ?? tenant.mrr,
    });
  }

  function handleToggleSuspend(tenant: TenantAccount) {
    if (tenant.status === "suspended") {
      const planDef = plans.find((p) => p.id === tenant.planId);
      onUpdateTenant(tenant.id, {
        status: "active",
        mrr: planDef?.priceMonthly ?? 0,
      });
    } else {
      onUpdateTenant(tenant.id, { status: "suspended", mrr: 0 });
    }
  }

  const pageMeta: Record<BackofficeTab, { title: string; subtitle: string }> = {
    overview: {
      title: "Visão Geral SaaS",
      subtitle:
        "Acompanhe receita recorrente (MRR), distribuição de planos e alertas de vencimento dos assinantes.",
    },
    tenants: {
      title: "Empresas & Assinantes",
      subtitle:
        "Gerencie donos de equipe, planos contratados, prazos de vencimento e status de acesso.",
    },
    plans: {
      title: "Planos & Limites",
      subtitle:
        "Configure preços mensais, limites de usuários e projetos de cada plano do KROMA.",
    },
  };

  return (
    <div className="kroma-shell">
      <aside className="kroma-sidebar">
        <div className="sidebar-brand-bar">
          <div className="sidebar-brand">
            <span className="brand-square">
              <BrandLogoIcon size={16} />
            </span>
            <span className="brand-name">KROMA</span>
            <span className="admin-role-pill">SaaS</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Navegação Backoffice SaaS">
          <div className="sidebar-section-label">BACKOFFICE</div>
          <ul className="sidebar-nav-list">
            <li>
              <button
                type="button"
                className={`sidebar-nav-item${activeTab === "overview" ? " is-active" : ""}`}
                onClick={() => setActiveTab("overview")}
              >
                <BarChartIcon size={15} />
                <span>Visão Geral</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`sidebar-nav-item${activeTab === "tenants" ? " is-active" : ""}`}
                onClick={() => setActiveTab("tenants")}
              >
                <UserCircleIcon size={15} />
                <span>Empresas</span>
                <span className="admin-nav-count">{tenants.length}</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`sidebar-nav-item${activeTab === "plans" ? " is-active" : ""}`}
                onClick={() => setActiveTab("plans")}
              >
                <SlidersIcon size={15} />
                <span>Planos &amp; Limites</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
          >
            {theme === "dark" ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            <span>{theme === "dark" ? "Tema claro" : "Tema escuro"}</span>
          </button>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onExitBackoffice}
          >
            <LogOutIcon size={15} />
            <span>Sair do Backoffice</span>
          </button>
        </div>
      </aside>

      <div className="kroma-main">
        <header className="kroma-topbar admin-console-topbar">
          <div className="admin-breadcrumb">
            <span className="admin-breadcrumb-root">Super Admin</span>
            <span className="admin-breadcrumb-sep">/</span>
            <strong>{pageMeta[activeTab].title}</strong>
          </div>
          <span className="admin-role-pill">Dono do Software</span>
        </header>

        <main className="kroma-workspace">
          <div className="secondary-view-wrap">
            <div className="board-subheader">
              <div>
                <h1>{pageMeta[activeTab].title}</h1>
                <p>{pageMeta[activeTab].subtitle}</p>
              </div>
            </div>

            {activeTab === "overview" && (
              <div className="admin-overview-stack">
                <div className="metrics-kpi-grid">
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">MRR (Receita Mensal)</span>
                    <strong className="metric-kpi-value">
                      {formatBrl(stats.totalMrr)}
                    </strong>
                    <span className="metric-kpi-sub">
                      {stats.paidCount} assinaturas pagas ativas
                    </span>
                  </div>
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">Empresas cadastradas</span>
                    <strong className="metric-kpi-value">
                      {tenants.length}
                    </strong>
                    <span className="metric-kpi-sub">
                      {stats.activeCount} ativas · {stats.trialCount} em trial
                    </span>
                  </div>
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">Usuários na plataforma</span>
                    <strong className="metric-kpi-value">
                      {stats.totalUsers}
                    </strong>
                    <span className="metric-kpi-sub">
                      Somando todas as organizações
                    </span>
                  </div>
                  <div className="panel-card metric-kpi-card">
                    <span className="metric-kpi-label">Atenção / Vencimentos</span>
                    <strong className="metric-kpi-value">
                      {stats.alertCount}
                    </strong>
                    <span className="metric-kpi-sub">
                      Contas vencendo ou suspensas
                    </span>
                  </div>
                </div>

                <section className="panel-card admin-table-card">
                  <div className="admin-table-head-bar">
                    <h3>Assinaturas que precisam de atenção</h3>
                    <button
                      type="button"
                      className="secondary-btn credential-btn"
                      onClick={() => setActiveTab("tenants")}
                    >
                      Gerenciar todas
                    </button>
                  </div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Empresa / Dono</th>
                          <th>Plano</th>
                          <th>Status</th>
                          <th>Vencimento</th>
                          <th className="admin-cell-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tenants
                          .filter(
                            (t) =>
                              t.status === "expiring" ||
                              t.status === "suspended" ||
                              t.status === "trial",
                          )
                          .map((t) => (
                            <tr key={t.id}>
                              <td>
                                <strong>{t.companyName}</strong>
                                <div className="admin-row-sub">
                                  {t.ownerName} · {t.ownerEmail}
                                </div>
                              </td>
                              <td>
                                <code className="catalog-code">
                                  {plans.find((p) => p.id === t.planId)?.name ??
                                    t.planId}
                                </code>
                              </td>
                              <td>
                                <span
                                  className={`saas-status-pill ${STATUS_META[t.status].className}`}
                                >
                                  {STATUS_META[t.status].label}
                                </span>
                              </td>
                              <td className="admin-cell-muted">
                                {t.expiresAt === "2099-12-31"
                                  ? "Sem vencimento"
                                  : formatDueDateLabel(t.expiresAt)}
                              </td>
                              <td className="admin-cell-right">
                                <button
                                  type="button"
                                  className="secondary-btn credential-btn"
                                  onClick={() => handleRenew30Days(t)}
                                >
                                  +30 dias
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {activeTab === "tenants" && (
              <div className="admin-section-stack">
                <div className="saas-filters-row">
                  <div className="admin-search-bar saas-search-grow">
                    <SearchIcon size={14} className="control-icon" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar por empresa, dono ou e-mail..."
                    />
                  </div>
                  <select
                    className="inline-status-select"
                    value={planFilter}
                    onChange={(e) =>
                      setPlanFilter(e.target.value as "all" | SaasPlanId)
                    }
                    aria-label="Filtrar por plano"
                  >
                    <option value="all">Todos os planos</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    className="inline-status-select"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as "all" | TenantStatus)
                    }
                    aria-label="Filtrar por status"
                  >
                    <option value="all">Todos os status</option>
                    <option value="active">Ativo</option>
                    <option value="trial">Trial</option>
                    <option value="expiring">Vencendo</option>
                    <option value="suspended">Suspenso</option>
                  </select>
                </div>

                <section className="panel-card admin-table-card">
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Empresa / Dono</th>
                          <th>Plano</th>
                          <th>Status</th>
                          <th>Vencimento</th>
                          <th>Uso</th>
                          <th>MRR</th>
                          <th className="admin-cell-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTenants.map((tenant) => (
                          <tr
                            key={tenant.id}
                            className={
                              tenant.status === "suspended" ? "is-inactive" : ""
                            }
                          >
                            <td>
                              <strong>{tenant.companyName}</strong>
                              <div className="admin-row-sub">
                                {tenant.ownerName} · {tenant.ownerEmail}
                              </div>
                            </td>
                            <td>
                              <select
                                className="inline-status-select"
                                value={tenant.planId}
                                onChange={(e) =>
                                  handleChangePlan(
                                    tenant,
                                    e.target.value as SaasPlanId,
                                  )
                                }
                                aria-label={`Plano de ${tenant.companyName}`}
                              >
                                {plans.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <span
                                className={`saas-status-pill ${STATUS_META[tenant.status].className}`}
                              >
                                {STATUS_META[tenant.status].label}
                              </span>
                            </td>
                            <td className="admin-cell-muted">
                              {tenant.expiresAt === "2099-12-31"
                                ? "Sem vencimento"
                                : formatDueDateLabel(tenant.expiresAt)}
                            </td>
                            <td className="admin-cell-muted">
                              {tenant.usersCount} usr · {tenant.projectsCount}{" "}
                              proj
                            </td>
                            <td className="admin-cell-num">
                              {formatBrl(tenant.mrr)}
                            </td>
                            <td className="admin-cell-right">
                              <div className="admin-row-actions">
                                {tenant.planId !== "free" && (
                                  <button
                                    type="button"
                                    className="secondary-btn credential-btn"
                                    onClick={() => handleRenew30Days(tenant)}
                                  >
                                    +30 dias
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="secondary-btn credential-btn"
                                  onClick={() => handleToggleSuspend(tenant)}
                                >
                                  {tenant.status === "suspended"
                                    ? "Reativar"
                                    : "Suspender"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {activeTab === "plans" && (
              <div className="catalogs-grid">
                {plans.map((plan) => (
                  <section key={plan.id} className="panel-card settings-card">
                    <div className="settings-card-head">
                      <div>
                        <h3 className="panel-section-heading">{plan.name}</h3>
                        <p className="settings-card-sub">
                          {
                            tenants.filter((t) => t.planId === plan.id).length
                          }{" "}
                          empresa(s) neste plano
                        </p>
                      </div>
                      <strong>{formatBrl(plan.priceMonthly)}/mês</strong>
                    </div>

                    <div className="detail-props-stack">
                      <label className="drawer-field">
                        <span>Valor mensal (R$)</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.priceMonthly}
                          onChange={(e) =>
                            onUpdatePlan(plan.id, {
                              priceMonthly: Math.max(
                                0,
                                Number(e.target.value) || 0,
                              ),
                            })
                          }
                        />
                      </label>
                      <label className="drawer-field">
                        <span>Limite de usuários (vazio = ilimitado)</span>
                        <input
                          type="number"
                          min={1}
                          value={plan.maxUsers ?? ""}
                          placeholder="Ilimitado"
                          onChange={(e) =>
                            onUpdatePlan(plan.id, {
                              maxUsers: e.target.value
                                ? Math.max(1, Number(e.target.value))
                                : null,
                            })
                          }
                        />
                      </label>
                      <label className="drawer-field">
                        <span>Limite de projetos (vazio = ilimitado)</span>
                        <input
                          type="number"
                          min={1}
                          value={plan.maxProjects ?? ""}
                          placeholder="Ilimitado"
                          onChange={(e) =>
                            onUpdatePlan(plan.id, {
                              maxProjects: e.target.value
                                ? Math.max(1, Number(e.target.value))
                                : null,
                            })
                          }
                        />
                      </label>
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
