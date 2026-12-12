import { useEffect, useMemo, useState } from "react";
import type {
  AutomationRule,
  ColumnDef,
  ColumnId,
  GitHubConfig,
  GitHubRepoItem,
  GitHubTriggerEvent,
  NamingConfig,
  WebhookLogEntry,
} from "../types/kanban";
import {
  AVAILABLE_GITHUB_REPOS,
  GITHUB_TRIGGER_META,
} from "../data/initial-data";
import {
  formatBranchName,
  formatTaskCode,
  sanitizePrefix,
} from "../utils/naming";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  GitBranchIcon,
  GithubIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "./icons";

const TRIGGER_OPTIONS: GitHubTriggerEvent[] = [
  "branch_created",
  "pr_opened",
  "pr_changes_requested",
  "pr_approved",
  "pr_merged",
  "pr_closed",
];

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    return true;
  } catch {
    return false;
  }
}

interface AutomationsViewProps {
  githubConfig: GitHubConfig;
  namingConfig: NamingConfig;
  nextTaskCode: string;
  columns: ColumnDef[];
  rules: AutomationRule[];
  logs: WebhookLogEntry[];
  onUpdateGithubConfig: (patch: Partial<GitHubConfig>) => void;
  onUpdateNamingConfig: (patch: Partial<NamingConfig>) => void;
  onApplyNamingToExisting: () => void;
  onToggleRule: (ruleId: string) => void;
  onChangeRuleTarget: (ruleId: string, targetColumn: ColumnId) => void;
  onAddRule: (rule: AutomationRule) => void;
  onDeleteRule: (ruleId: string) => void;
  onClearLogs: () => void;
  onSelectTaskById: (taskId: string) => void;
}

export function AutomationsView({
  githubConfig,
  namingConfig,
  nextTaskCode,
  columns,
  rules,
  logs,
  onUpdateGithubConfig,
  onUpdateNamingConfig,
  onApplyNamingToExisting,
  onToggleRule,
  onChangeRuleTarget,
  onAddRule,
  onDeleteRule,
  onClearLogs,
  onSelectTaskById,
}: AutomationsViewProps) {
  const [activeTab, setActiveTab] = useState<"github" | "rules" | "logs">(
    "github",
  );
  const [showSecret, setShowSecret] = useState(false);
  const [showAdvancedWebhook, setShowAdvancedWebhook] = useState(false);
  const [copiedField, setCopiedField] = useState<"url" | "secret" | null>(null);
  const [appliedNamingFeedback, setAppliedNamingFeedback] = useState(false);

  // Repo selector modal state
  const [repoPickerOpen, setRepoPickerOpen] = useState(false);
  const [repoSearch, setRepoSearch] = useState("");

  useEffect(() => {
    if (!repoPickerOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setRepoPickerOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [repoPickerOpen]);

  // New rule form state
  const [creatingRule, setCreatingRule] = useState(false);
  const [newRuleTrigger, setNewRuleTrigger] =
    useState<GitHubTriggerEvent>("pr_approved");
  const [newRuleTarget, setNewRuleTarget] = useState<ColumnId>(
    columns[columns.length - 1]?.id ?? columns[0]?.id ?? "done",
  );
  const [newRuleDesc, setNewRuleDesc] = useState("");

  const connectedRepoMeta = useMemo(
    () =>
      AVAILABLE_GITHUB_REPOS.find(
        (r) =>
          r.id === githubConfig.repoId || r.fullName === githubConfig.repo,
      ),
    [githubConfig.repoId, githubConfig.repo],
  );

  const filteredRepos = useMemo(() => {
    const q = repoSearch.trim().toLowerCase();
    if (!q) return AVAILABLE_GITHUB_REPOS;
    return AVAILABLE_GITHUB_REPOS.filter((r) =>
      r.fullName.toLowerCase().includes(q),
    );
  }, [repoSearch]);

  async function handleCopy(field: "url" | "secret", value: string) {
    const ok = await copyText(value);
    if (ok) {
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 1500);
    }
  }

  function handleSelectRepo(item: GitHubRepoItem) {
    const repoSlug = item.fullName.split("/")[1] ?? "repo";
    onUpdateGithubConfig({
      connected: true,
      repoId: item.id,
      repo: item.fullName,
      webhookActive: true,
      webhookUrl: `https://api.kroma.dev/v1/webhooks/github/${repoSlug}`,
    });
    setRepoPickerOpen(false);
    setRepoSearch("");
  }

  function handleDisconnectRepo() {
    onUpdateGithubConfig({
      connected: false,
      webhookActive: false,
    });
  }

  function handleCreateRuleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const meta = GITHUB_TRIGGER_META[newRuleTrigger];
    const rule: AutomationRule = {
      id: `auto-custom-${Date.now()}`,
      triggerType: newRuleTrigger,
      trigger: meta.label,
      description: newRuleDesc.trim() || meta.defaultDescription,
      targetColumn: newRuleTarget,
      enabled: true,
      custom: true,
    };
    onAddRule(rule);
    setNewRuleDesc("");
    setCreatingRule(false);
  }

  const maskedSecret = `${githubConfig.webhookSecret.slice(0, 6)}••••••••••••${githubConfig.webhookSecret.slice(-4)}`;
  const activePrefix = sanitizePrefix(namingConfig.prefix);
  const sampleCode1 = formatTaskCode(namingConfig.startNumber, namingConfig);
  const sampleCode2 = formatTaskCode(namingConfig.startNumber + 1, namingConfig);
  const sampleCode3 = formatTaskCode(namingConfig.startNumber + 2, namingConfig);
  const sampleBranch = formatBranchName(
    {
      code: sampleCode1,
      title: "Adicionar autenticação SSO",
      type: "feature",
    },
    namingConfig,
  );

  function handleApplyNamingClick() {
    onApplyNamingToExisting();
    setAppliedNamingFeedback(true);
    window.setTimeout(() => setAppliedNamingFeedback(false), 1800);
  }

  return (
    <div className="secondary-view-wrap">
      <nav
        className="settings-page-tabs"
        role="tablist"
        aria-label="Páginas de automações e GitHub"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "github"}
          className={`settings-page-tab${activeTab === "github" ? " is-active" : ""}`}
          onClick={() => setActiveTab("github")}
        >
          GitHub &amp; Branches
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "rules"}
          className={`settings-page-tab${activeTab === "rules" ? " is-active" : ""}`}
          onClick={() => setActiveTab("rules")}
        >
          Regras de Automação
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "logs"}
          className={`settings-page-tab${activeTab === "logs" ? " is-active" : ""}`}
          onClick={() => setActiveTab("logs")}
        >
          Log de Webhooks
        </button>
      </nav>

      <div className="board-subheader">
        <div>
          <h1>
            {activeTab === "github"
              ? "GitHub & Padrão de Branches"
              : activeTab === "rules"
                ? "Regras de Automação"
                : "Log de Webhooks"}
          </h1>
          <p>
            {activeTab === "github"
              ? "Conecte seu repositório via GitHub App e configure o padrão de código de demanda e nomes de branch."
              : activeTab === "rules"
                ? "Defina para qual etapa do fluxo cada evento de branch ou Pull Request deve mover a demanda."
                : "Registro dos últimos eventos processados pelo webhook do GitHub."}
          </p>
        </div>
        {activeTab === "rules" && (
          <button
            type="button"
            className="secondary-btn"
            onClick={() => setCreatingRule((v) => !v)}
          >
            <PlusIcon size={13} />
            {creatingRule ? "Cancelar" : "Nova regra"}
          </button>
        )}
        {activeTab === "logs" && logs.length > 0 && (
          <button
            type="button"
            className="secondary-btn"
            onClick={onClearLogs}
          >
            Limpar histórico
          </button>
        )}
      </div>

      {activeTab === "github" && (
        <>
          {/* Section 1: Repository Connection (GitHub App) */}
          <section className="panel-card auto-config-card">
        {githubConfig.connected ? (
          <>
            <div className="auto-config-top">
              <div className="panel-repo-info">
                <span className="panel-icon-box">
                  <GithubIcon size={18} />
                </span>
                <div className="repo-readonly-info">
                  <div className="repo-title-line">
                    <h3>{githubConfig.repo}</h3>
                    <span className="repo-visibility-badge">
                      {connectedRepoMeta?.visibility === "public"
                        ? "Público"
                        : "Privado"}
                    </span>
                  </div>
                  <p className="repo-synced-meta">
                    Conectado via GitHub App · branch padrão{" "}
                    <code>{connectedRepoMeta?.defaultBranch ?? "main"}</code> ·
                    ID <code>#{githubConfig.repoId ?? 1049201}</code>
                  </p>
                </div>
              </div>

              <div className="webhook-toggle-group">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setRepoPickerOpen(true)}
                >
                  Trocar repositório
                </button>
                <button
                  type="button"
                  className="secondary-btn repo-disconnect-btn"
                  onClick={handleDisconnectRepo}
                >
                  Desconectar
                </button>
                <span
                  className={`webhook-status-badge${
                    githubConfig.webhookActive ? "" : " webhook-status-paused"
                  }`}
                >
                  <span
                    className={`webhook-dot${
                      githubConfig.webhookActive ? "" : " webhook-dot-paused"
                    }`}
                  />
                  {githubConfig.webhookActive
                    ? "Webhook ativo"
                    : "Webhook pausado"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={githubConfig.webhookActive}
                  aria-label="Ativar ou pausar webhook"
                  className={`toggle-switch${
                    githubConfig.webhookActive ? " toggle-switch-on" : ""
                  }`}
                  onClick={() =>
                    onUpdateGithubConfig({
                      webhookActive: !githubConfig.webhookActive,
                    })
                  }
                >
                  <span className="toggle-thumb" />
                </button>
              </div>
            </div>

            <div className="auto-matching-row">
              <span className="auto-mini-label">
                Identificar código ({activePrefix}-*) em:
              </span>
              <div className="matching-pills">
                <button
                  type="button"
                  className={`match-pill${githubConfig.matchBranch ? " is-on" : ""}`}
                  onClick={() =>
                    onUpdateGithubConfig({
                      matchBranch: !githubConfig.matchBranch,
                    })
                  }
                >
                  {githubConfig.matchBranch && <CheckIcon size={11} />}
                  <span>Nome da branch</span>
                </button>
                <button
                  type="button"
                  className={`match-pill${githubConfig.matchPrTitle ? " is-on" : ""}`}
                  onClick={() =>
                    onUpdateGithubConfig({
                      matchPrTitle: !githubConfig.matchPrTitle,
                    })
                  }
                >
                  {githubConfig.matchPrTitle && <CheckIcon size={11} />}
                  <span>Título do Pull Request</span>
                </button>
                <button
                  type="button"
                  className={`match-pill${githubConfig.matchCommit ? " is-on" : ""}`}
                  onClick={() =>
                    onUpdateGithubConfig({
                      matchCommit: !githubConfig.matchCommit,
                    })
                  }
                >
                  {githubConfig.matchCommit && <CheckIcon size={11} />}
                  <span>Mensagem de commit</span>
                </button>
              </div>
            </div>

            {/* Collapsible Advanced Manual Webhook Section */}
            <div className="advanced-webhook-wrap">
              <button
                type="button"
                className="advanced-webhook-toggle"
                onClick={() => setShowAdvancedWebhook((v) => !v)}
                aria-expanded={showAdvancedWebhook}
              >
                {showAdvancedWebhook ? (
                  <ChevronDownIcon size={14} />
                ) : (
                  <ChevronRightIcon size={14} />
                )}
                <span>Configuração manual de webhook (avançado)</span>
              </button>

              {showAdvancedWebhook && (
                <div className="auto-credentials-grid">
                  <div className="credential-box">
                    <span className="auto-mini-label">
                      Endpoint URL do Webhook
                    </span>
                    <div className="credential-row">
                      <code className="credential-value">
                        {githubConfig.webhookUrl}
                      </code>
                      <button
                        type="button"
                        className="secondary-btn credential-btn"
                        onClick={() =>
                          handleCopy("url", githubConfig.webhookUrl)
                        }
                      >
                        {copiedField === "url" ? (
                          <>
                            <CheckIcon size={12} />
                            Copiado
                          </>
                        ) : (
                          <>
                            <CopyIcon size={12} />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="credential-box">
                    <span className="auto-mini-label">
                      Webhook Secret (HMAC-SHA256)
                    </span>
                    <div className="credential-row">
                      <code className="credential-value">
                        {showSecret ? githubConfig.webhookSecret : maskedSecret}
                      </code>
                      <div className="credential-btn-pair">
                        <button
                          type="button"
                          className="secondary-btn credential-btn"
                          onClick={() => setShowSecret((v) => !v)}
                        >
                          {showSecret ? "Ocultar" : "Mostrar"}
                        </button>
                        <button
                          type="button"
                          className="secondary-btn credential-btn"
                          onClick={() =>
                            handleCopy("secret", githubConfig.webhookSecret)
                          }
                        >
                          {copiedField === "secret" ? (
                            <>
                              <CheckIcon size={12} />
                              Copiado
                            </>
                          ) : (
                            <>
                              <CopyIcon size={12} />
                              Copiar
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="repo-disconnected-state">
            <div className="panel-repo-info">
              <span className="panel-icon-box">
                <GithubIcon size={18} />
              </span>
              <div>
                <h3>Nenhum repositório conectado</h3>
                <p>
                  Conecte sua conta via GitHub App para selecionar um
                  repositório oficial e ativar as automações de fluxo.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="primary-btn"
              onClick={() => setRepoPickerOpen(true)}
            >
              <GithubIcon size={14} />
              <span>Conectar repositório GitHub</span>
            </button>
          </div>
        )}
      </section>

      {/* Section 2: Naming & Branch Pattern Config */}
      <section className="panel-card naming-config-card">
        <div className="auto-block-header">
          <div>
            <h2>Padrão de código e nome da branch</h2>
            <p>
              Defina o prefixo sequencial das demandas (ex.:{" "}
              <code>CON-001</code>, <code>CON-002</code>) e escolha como as
              branches serão geradas — com ou sem sufixo.
            </p>
          </div>
          <button
            type="button"
            className="secondary-btn"
            onClick={handleApplyNamingClick}
          >
            {appliedNamingFeedback ? (
              <>
                <CheckIcon size={13} />
                Demandas atualizadas!
              </>
            ) : (
              <span>Aplicar às demandas existentes</span>
            )}
          </button>
        </div>

        <div className="naming-fields-grid">
          <label className="drawer-field">
            <span>Prefixo do código</span>
            <input
              type="text"
              maxLength={6}
              value={namingConfig.prefix}
              onChange={(e) =>
                onUpdateNamingConfig({
                  prefix: e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, ""),
                })
              }
              onBlur={() => {
                if (!namingConfig.prefix.trim()) {
                  onUpdateNamingConfig({ prefix: "TSK" });
                }
              }}
              placeholder="Ex: CON, TSK, DEV"
            />
          </label>

          <label className="drawer-field">
            <span>Formato da numeração</span>
            <select
              value={namingConfig.numberPadding}
              onChange={(e) =>
                onUpdateNamingConfig({
                  numberPadding: Number.parseInt(e.target.value, 10),
                })
              }
            >
              <option value={3}>3 dígitos (001, 002, 003)</option>
              <option value={4}>4 dígitos (0001, 0002, 0003)</option>
              <option value={0}>Sem zeros à esquerda (1, 2, 3)</option>
            </select>
          </label>

          <label className="drawer-field">
            <span>Número inicial</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={namingConfig.startNumber}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                onUpdateNamingConfig({
                  startNumber: Number.isNaN(parsed) ? 1 : Math.max(1, parsed),
                });
              }}
            />
          </label>

          <label className="drawer-field">
            <span>Caixa da branch</span>
            <select
              value={namingConfig.branchCase}
              onChange={(e) =>
                onUpdateNamingConfig({
                  branchCase: e.target.value as "lower" | "upper",
                })
              }
            >
              <option value="lower">Minúsculas (con-001)</option>
              <option value="upper">MAIÚSCULAS (CON-001)</option>
            </select>
          </label>

          <label className="drawer-field">
            <span>Separador na branch</span>
            <select
              value={namingConfig.branchSeparator}
              onChange={(e) =>
                onUpdateNamingConfig({
                  branchSeparator: e.target.value as "-" | "_",
                })
              }
            >
              <option value="-">Hífen (CON-001)</option>
              <option value="_">Underline (CON_001)</option>
            </select>
          </label>
        </div>

        <div className="naming-toggles-row">
          <button
            type="button"
            className={`match-pill${namingConfig.branchIncludeType ? " is-on" : ""}`}
            onClick={() =>
              onUpdateNamingConfig({
                branchIncludeType: !namingConfig.branchIncludeType,
              })
            }
          >
            {namingConfig.branchIncludeType && <CheckIcon size={11} />}
            <span>Prefixo de tipo (feat/, fix/, refactor/)</span>
          </button>

          <button
            type="button"
            className={`match-pill${namingConfig.branchIncludeSlug ? " is-on" : ""}`}
            onClick={() =>
              onUpdateNamingConfig({
                branchIncludeSlug: !namingConfig.branchIncludeSlug,
              })
            }
          >
            {namingConfig.branchIncludeSlug && <CheckIcon size={11} />}
            <span>Sufixo com título da tarefa</span>
          </button>
        </div>

        <div className="naming-preview-bar">
          <div className="naming-preview-item">
            <span className="auto-mini-label">Sequência de demandas</span>
            <div className="naming-preview-seq">
              <code>{sampleCode1}</code>
              <span>→</span>
              <code>{sampleCode2}</code>
              <span>→</span>
              <code>{sampleCode3}</code>
              <span className="naming-next-hint">
                (próxima nova: <strong>{nextTaskCode}</strong>)
              </span>
            </div>
          </div>

          <div className="naming-preview-item">
            <span className="auto-mini-label">Exemplo de branch gerada</span>
            <span className="git-pill git-pill-branch">
              <GitBranchIcon size={12} className="git-pill-icon" />
              <span className="git-pill-text">{sampleBranch}</span>
            </span>
          </div>
        </div>
      </section>
        </>
      )}

      {/* Section 3: Automation Rules + Add Custom Rule */}
      {activeTab === "rules" && (
      <section className="auto-section-block">
        {creatingRule && (
          <form
            className="panel-card new-rule-form"
            onSubmit={handleCreateRuleSubmit}
          >
            <div className="drawer-meta-grid">
              <label className="drawer-field">
                <span>Gatilho do GitHub</span>
                <select
                  value={newRuleTrigger}
                  onChange={(e) =>
                    setNewRuleTrigger(e.target.value as GitHubTriggerEvent)
                  }
                >
                  {TRIGGER_OPTIONS.map((ev) => (
                    <option key={ev} value={ev}>
                      {GITHUB_TRIGGER_META[ev].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="drawer-field">
                <span>Mover para coluna</span>
                <select
                  value={newRuleTarget}
                  onChange={(e) => setNewRuleTarget(e.target.value)}
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="drawer-field">
              <span>Descrição (opcional)</span>
              <input
                type="text"
                value={newRuleDesc}
                onChange={(e) => setNewRuleDesc(e.target.value)}
                placeholder={
                  GITHUB_TRIGGER_META[newRuleTrigger].defaultDescription
                }
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setCreatingRule(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="primary-btn">
                Salvar regra
              </button>
            </div>
          </form>
        )}

        <div className="rules-grid">
          {rules.map((rule) => {
            const targetCol = columns.find((c) => c.id === rule.targetColumn);
            const meta = GITHUB_TRIGGER_META[rule.triggerType];
            return (
              <div
                key={rule.id}
                className={`panel-card rule-card${
                  rule.enabled ? "" : " rule-card-disabled"
                }`}
              >
                <div className="rule-card-main">
                  <div className="rule-title-row">
                    <h3>
                      {rule.triggerType === "branch_created"
                        ? `Branch criada com código ${activePrefix}-*`
                        : rule.trigger}
                    </h3>
                    {meta && (
                      <code className="rule-event-code">
                        {meta.webhookEvent}
                      </code>
                    )}
                    {targetCol && (
                      <span className="badge-subtle">
                        <span
                          className="col-dot"
                          style={{ background: targetCol.dotColor }}
                        />
                        {targetCol.title}
                      </span>
                    )}
                  </div>
                  <p>{rule.description}</p>
                </div>

                <div className="rule-card-controls">
                  <label className="rule-target-field">
                    <span>Mover para</span>
                    <select
                      className="inline-status-select"
                      value={rule.targetColumn}
                      onChange={(e) =>
                        onChangeRuleTarget(rule.id, e.target.value)
                      }
                    >
                      {columns.map((col) => (
                        <option key={col.id} value={col.id}>
                          {col.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    className={`toggle-switch${
                      rule.enabled ? " toggle-switch-on" : ""
                    }`}
                    onClick={() => onToggleRule(rule.id)}
                  >
                    <span className="toggle-thumb" />
                  </button>

                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    title="Remover regra"
                    aria-label={`Remover regra ${rule.trigger}`}
                    onClick={() => onDeleteRule(rule.id)}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              </div>
            );
          })}

          {rules.length === 0 && (
            <div className="panel-card list-empty">
              Nenhuma regra configurada. Clique em &ldquo;Nova regra&rdquo; para
              criar sua primeira automação.
            </div>
          )}
        </div>
      </section>
      )}

      {/* Section 4: Webhook Execution Log */}
      {activeTab === "logs" && (
      <section className="auto-section-block">
        <div className="list-group">
          {logs.length === 0 ? (
            <div className="list-empty">
              Nenhum evento recebido pelo webhook até o momento.
            </div>
          ) : (
            <div className="webhook-log-list">
              {logs.map((entry) => (
                <div key={entry.id} className="webhook-log-row">
                  <div className="webhook-log-main">
                    <span className="log-time">{entry.timestamp}</span>
                    <code className="rule-event-code">{entry.event}</code>
                    {entry.taskId ? (
                      <button
                        type="button"
                        className="log-task-link"
                        onClick={() => onSelectTaskById(entry.taskId!)}
                        title="Abrir detalhes da demanda"
                      >
                        {entry.taskCode}
                      </button>
                    ) : (
                      <span className="task-code">{entry.taskCode}</span>
                    )}
                    <span className="log-summary">{entry.summary}</span>
                  </div>

                  <div className="webhook-log-right">
                    {entry.transition && (
                      <span className="log-transition">{entry.transition}</span>
                    )}
                    <span
                      className={`log-status-pill log-status-${entry.status}`}
                    >
                      {entry.status === "success"
                        ? "Executado"
                        : entry.status === "blocked"
                          ? "Bloqueado"
                          : "Ignorado"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* GitHub App Repository Picker Modal */}
      {repoPickerOpen && (
        <div
          className="overlay-backdrop overlay-center"
          onClick={() => setRepoPickerOpen(false)}
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Selecionar repositório do GitHub"
          >
            <div className="modal-header">
              <div>
                <GithubIcon size={16} />
                <h2>Selecionar repositório do GitHub</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setRepoPickerOpen(false)}
                aria-label="Fechar"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="modal-form">
              <p className="repo-picker-hint">
                Repositórios sincronizados da organização{" "}
                <code>kroma-labs</code> via GitHub App. O nome e o webhook são
                vinculados automaticamente pelo ID oficial do repositório.
              </p>

              <label className="search-input-wrap repo-picker-search">
                <SearchIcon size={14} className="control-icon" />
                <input
                  type="search"
                  autoFocus
                  value={repoSearch}
                  onChange={(e) => setRepoSearch(e.target.value)}
                  placeholder="Filtrar repositórios..."
                  aria-label="Filtrar repositórios do GitHub"
                />
              </label>

              <div className="repo-picker-list">
                {filteredRepos.map((item) => {
                  const isCurrent =
                    githubConfig.connected &&
                    (githubConfig.repoId === item.id ||
                      githubConfig.repo === item.fullName);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`repo-picker-item${
                        isCurrent ? " is-selected" : ""
                      }`}
                      onClick={() => handleSelectRepo(item)}
                    >
                      <div className="repo-picker-item-main">
                        <GithubIcon size={14} className="control-icon" />
                        <span className="repo-picker-name">
                          {item.fullName}
                        </span>
                        <span className="repo-visibility-badge">
                          {item.visibility === "public" ? "Público" : "Privado"}
                        </span>
                      </div>

                      <div className="repo-picker-item-right">
                        <span className="repo-picker-branch">
                          {item.defaultBranch}
                        </span>
                        {isCurrent && (
                          <span className="repo-picker-check">
                            <CheckIcon size={12} />
                            Conectado
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}

                {filteredRepos.length === 0 && (
                  <div className="list-empty">
                    Nenhum repositório encontrado para &ldquo;{repoSearch}&rdquo;.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
