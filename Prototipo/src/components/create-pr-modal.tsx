import { useEffect, useMemo, useState } from "react";
import type { Assignee, Task } from "../types/kanban";
import { formatCommitMessage } from "../utils/naming";
import {
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  GitBranchIcon,
  GitPullRequestIcon,
  PlusIcon,
  SearchIcon,
} from "./icons";
import { UserAvatar } from "./user-avatar";

const DEFAULT_ENVIRONMENT_BRANCHES = [
  "main",
  "develop",
  "homol",
  "staging",
  "release",
];

const BRANCH_ENV_LABELS: Record<string, string> = {
  main: "Produção",
  develop: "Desenvolvimento",
  homol: "Homologação",
  staging: "Staging",
  release: "Release",
};

export interface CreatePrPayload {
  baseBranch: string;
  title: string;
  description?: string;
  reviewerId: string;
  authorId: string;
  signedByAuthor: boolean;
  isDraft: boolean;
  replicateTargetBranches: string[];
}

interface CreatePrModalProps {
  task: Task;
  branchName: string;
  baseBranch?: string;
  repo: string;
  assignees: Assignee[];
  currentUser: Assignee;
  onClose: () => void;
  onConfirm: (payload: CreatePrPayload) => void;
}

export function CreatePrModal({
  task,
  branchName,
  baseBranch: initialBaseBranch = "main",
  repo,
  assignees,
  currentUser,
  onClose,
  onConfirm,
}: CreatePrModalProps) {
  const [baseBranch, setBaseBranch] = useState(initialBaseBranch);
  const [title, setTitle] = useState(() => formatCommitMessage(task));
  const [description, setDescription] = useState("");
  const reviewerCandidates = assignees.filter((a) => a.id !== currentUser.id);
  const selectableReviewers =
    reviewerCandidates.length > 0 ? reviewerCandidates : assignees;
  // Já vem preenchido com o code review definido na demanda.
  const [reviewerId, setReviewerId] = useState<string>(() =>
    task.reviewerId &&
    selectableReviewers.some((person) => person.id === task.reviewerId)
      ? task.reviewerId
      : "",
  );
  const [isDraft, setIsDraft] = useState(true);
  const [signed, setSigned] = useState(true);

  // Cherry-pick multi-branch replication state
  const [replicateEnabled, setReplicateEnabled] = useState(false);
  const [branchPool, setBranchPool] = useState<string[]>(
    DEFAULT_ENVIRONMENT_BRANCHES,
  );
  const [branchInput, setBranchInput] = useState("");
  const [selectedReplicateBranches, setSelectedReplicateBranches] = useState<
    string[]
  >([]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Remove baseBranch from selected replication branches if user switches baseBranch
  useEffect(() => {
    setSelectedReplicateBranches((prev) => prev.filter((b) => b !== baseBranch));
  }, [baseBranch]);

  const candidateBranches = useMemo(
    () => branchPool.filter((b) => b !== baseBranch),
    [branchPool, baseBranch],
  );

  const filteredBranches = useMemo(() => {
    const q = branchInput.trim().toLowerCase();
    if (!q) return candidateBranches;
    return candidateBranches.filter((b) => b.toLowerCase().includes(q));
  }, [candidateBranches, branchInput]);

  const normalizedInput = branchInput.trim().replace(/\s+/g, "-");
  const canAddCustomBranch = Boolean(
    normalizedInput &&
      normalizedInput !== baseBranch &&
      !branchPool.some(
        (b) => b.toLowerCase() === normalizedInput.toLowerCase(),
      ),
  );

  function toggleReplicateBranch(target: string) {
    setSelectedReplicateBranches((prev) =>
      prev.includes(target)
        ? prev.filter((b) => b !== target)
        : [...prev, target],
    );
  }

  const allFilteredSelected =
    filteredBranches.length > 0 &&
    filteredBranches.every((b) => selectedReplicateBranches.includes(b));

  function toggleAllFilteredBranches() {
    if (filteredBranches.length === 0) return;
    setSelectedReplicateBranches((prev) => {
      if (allFilteredSelected) {
        return prev.filter((b) => !filteredBranches.includes(b));
      }
      const next = new Set(prev);
      for (const b of filteredBranches) next.add(b);
      return Array.from(next);
    });
  }

  function handleAddCustomBranch() {
    if (!canAddCustomBranch) return;
    setBranchPool((prev) => [...prev, normalizedInput]);
    setSelectedReplicateBranches((prev) =>
      prev.includes(normalizedInput) ? prev : [...prev, normalizedInput],
    );
    setBranchInput("");
  }

  const activeReplicateTargets = replicateEnabled
    ? selectedReplicateBranches
    : [];

  const replicateValid =
    !replicateEnabled || activeReplicateTargets.length > 0;

  const canSubmit = Boolean(
    title.trim() && reviewerId && signed && replicateValid,
  );

  const totalPrCount = 1 + activeReplicateTargets.length;

  const submitLabel =
    totalPrCount > 1
      ? isDraft
        ? `Criar ${totalPrCount} Draft PRs`
        : `Criar ${totalPrCount} Pull Requests`
      : isDraft
        ? "Criar Draft Pull Request"
        : "Criar Pull Request";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    onConfirm({
      baseBranch,
      title: title.trim(),
      description: description.trim() || undefined,
      reviewerId,
      authorId: currentUser.id,
      signedByAuthor: true,
      isDraft,
      replicateTargetBranches: activeReplicateTargets,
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
        aria-label={`Abrir Pull Request para ${task.code}`}
      >
        {/* Jira-style Modal Header */}
        <header className="detail-modal-header jira-modal-header">
          <div className="jira-breadcrumb-row">
            <span className="jira-crumb-current">
              <span className="jira-subtask-badge-icon">
                <GitPullRequestIcon size={13} />
              </span>
              <span>{task.code}</span>
            </span>
            <span className="jira-crumb-sep">/</span>
            <span className="jira-crumb-current">Abrir Pull Request</span>
            <span className="jira-crumb-sep">/</span>
            <span className="pr-jira-repo-label">{repo}</span>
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

        {/* 2-Column Jira-Aligned Form */}
        <form className="pr-wide-form" onSubmit={handleSubmit}>
          <div className="detail-modal-grid jira-modal-grid">
            {/* Left Column: Title, Description + Multi-branch Cherry-pick Picker */}
            <div className="detail-modal-main jira-main-col">
              <section className="jira-section">
                <label className="jira-section-heading" htmlFor="pr-title-input">
                  Título do Pull Request <em className="field-req">*</em>
                </label>
                <input
                  id="pr-title-input"
                  type="text"
                  required
                  autoFocus
                  className="detail-title-input pr-jira-title-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="feat(TSK-104): ..."
                />
              </section>

              <section className="jira-section">
                <label className="jira-section-heading" htmlFor="pr-desc-input">
                  Descrição (opcional)
                </label>
                <textarea
                  id="pr-desc-input"
                  className="drawer-textarea jira-desc-textarea"
                  rows={replicateEnabled ? 4 : 7}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    "## O que foi feito\n- Descreva as principais mudanças...\n\n## Como testar\n- Passos para validação local ou em homologação..."
                  }
                />
              </section>

              {/* Multi-branch Cherry-pick Selector (below description!) */}
              {replicateEnabled && (
                <section className="jira-section pr-jira-replicate-section">
                  <div className="pr-multi-branch-head">
                    <div>
                      <span className="jira-section-heading">
                        Branches para replicação (cherry-pick)
                      </span>
                      <p className="field-helper">
                        Marque uma ou mais branches para abrir PRs replicados
                        com o mesmo nome de branch (<span>{branchName}</span>).
                      </p>
                    </div>
                    {selectedReplicateBranches.length > 0 && (
                      <span className="badge-subtle">
                        {selectedReplicateBranches.length}{" "}
                        {selectedReplicateBranches.length === 1
                          ? "selecionada"
                          : "selecionadas"}
                      </span>
                    )}
                  </div>

                  {/* Filter / Add Branch Input */}
                  <div className="pr-branch-input-row">
                    <div className="search-input-wrap pr-branch-search">
                      <SearchIcon size={13} className="control-icon" />
                      <input
                        type="text"
                        value={branchInput}
                        onChange={(e) => setBranchInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustomBranch();
                          }
                        }}
                        placeholder="Buscar ou digitar nova branch (ex: hml, qa, release/2.0)..."
                        aria-label="Buscar ou adicionar branch para cherry-pick"
                      />
                    </div>
                    {canAddCustomBranch && (
                      <button
                        type="button"
                        className="secondary-btn pr-add-branch-btn"
                        onClick={handleAddCustomBranch}
                      >
                        <PlusIcon size={13} />
                        <span>Adicionar &ldquo;{normalizedInput}&rdquo;</span>
                      </button>
                    )}
                  </div>

                  {/* Structured Selectable Branch Grid */}
                  <div
                    className="pr-branch-grid-table"
                    role="grid"
                    aria-label="Branches disponíveis para cherry-pick"
                  >
                    <div className="pr-branch-grid-head" role="row">
                      <button
                        type="button"
                        className={`row-checkbox${
                          allFilteredSelected ? " is-checked" : ""
                        }`}
                        disabled={filteredBranches.length === 0}
                        onClick={toggleAllFilteredBranches}
                        aria-label="Selecionar todas as branches listadas"
                        title="Selecionar todas"
                      >
                        {allFilteredSelected && <CheckIcon size={10} />}
                      </button>
                      <span>Branch</span>
                      <span>Ambiente</span>
                      <span>Ação</span>
                    </div>

                    <div className="pr-branch-grid-body">
                      {filteredBranches.map((branch) => {
                        const checked =
                          selectedReplicateBranches.includes(branch);
                        const envLabel =
                          BRANCH_ENV_LABELS[branch.toLowerCase()] ??
                          "Personalizada";
                        return (
                          <button
                            key={branch}
                            type="button"
                            role="row"
                            aria-selected={checked}
                            className={`pr-branch-grid-row${
                              checked ? " is-checked" : ""
                            }`}
                            onClick={() => toggleReplicateBranch(branch)}
                          >
                            <span className="checklist-box">
                              {checked && <CheckIcon size={11} />}
                            </span>
                            <span className="pr-branch-cell-name">
                              <GitBranchIcon
                                size={12}
                                className="control-icon"
                              />
                              <span className="pr-branch-name-text">{branch}</span>
                            </span>
                            <span className="pr-branch-cell-env">
                              {envLabel}
                            </span>
                            <span className="pr-branch-cell-action">
                              cherry-pick → {branch}
                            </span>
                          </button>
                        );
                      })}

                      {filteredBranches.length === 0 && !canAddCustomBranch && (
                        <div className="pr-branch-empty">
                          Nenhuma outra branch encontrada.
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </div>

            {/* Right Sidebar: Jira Accordion Cards */}
            <aside className="detail-modal-aside jira-aside-col">
              <div className="jira-accordion-card">
                <div className="jira-accordion-head pr-jira-card-head">
                  <span className="jira-accordion-title">
                    <span>Informações do PR</span>
                  </span>
                </div>
                <div className="jira-accordion-body">
                  <div className="jira-info-grid">
                    <span className="jira-info-label">Autor</span>
                    <div className="pr-aside-author">
                      <UserAvatar user={currentUser} />
                      <span>{currentUser.name}</span>
                    </div>

                    <span className="jira-info-label">
                      Reviewer <em className="field-req">*</em>
                    </span>
                    <div className="jira-select-box">
                      {reviewerId && (
                        <UserAvatar
                          user={assignees.find((a) => a.id === reviewerId)}
                        />
                      )}
                      <select
                        required
                        className="jira-prop-select"
                        aria-label="Reviewer responsável"
                        value={reviewerId}
                        onChange={(e) => setReviewerId(e.target.value)}
                      >
                        <option value="">Selecione...</option>
                        {selectableReviewers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                            {member.githubUsername
                              ? ` (@${member.githubUsername})`
                              : ""}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>

                    <span className="jira-info-label">Origem</span>
                    <code className="pr-jira-origin-code" title={branchName}>
                      {branchName}
                    </code>

                    <span className="jira-info-label">Destino</span>
                    <div className="jira-select-box">
                      <GitBranchIcon size={12} className="control-icon" />
                      <select
                        className="jira-prop-select"
                        aria-label="Branch de destino"
                        value={baseBranch}
                        onChange={(e) => setBaseBranch(e.target.value)}
                      >
                        {branchPool.map((branch) => (
                          <option key={branch} value={branch}>
                            {branch}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="jira-accordion-card">
                <div className="jira-accordion-head pr-jira-card-head">
                  <span className="jira-accordion-title">
                    <span>Opções do PR</span>
                  </span>
                </div>
                <div className="jira-accordion-body pr-jira-checks-body">
                  {/* Draft toggle (checked by default) */}
                  <button
                    type="button"
                    className={`pr-jira-check-row${isDraft ? " is-checked" : ""}`}
                    onClick={() => setIsDraft((v) => !v)}
                    aria-pressed={isDraft}
                    title="Permite acompanhamento sem liberar merge imediato."
                  >
                    <span className="checklist-box">
                      {isDraft && <CheckIcon size={11} />}
                    </span>
                    <span>Abrir como Draft</span>
                  </button>

                  {/* Signature toggle (checked by default) */}
                  <button
                    type="button"
                    className={`pr-jira-check-row${signed ? " is-checked" : ""}`}
                    onClick={() => setSigned((v) => !v)}
                    aria-pressed={signed}
                    title={
                      currentUser.githubUsername
                        ? `Signed-off-by: @${currentUser.githubUsername}`
                        : `Signed-off-by: ${currentUser.name}`
                    }
                  >
                    <span className="checklist-box">
                      {signed && <CheckIcon size={11} />}
                    </span>
                    <span>
                      Assinar como {currentUser.name}{" "}
                      <em className="field-req">*</em>
                    </span>
                  </button>

                  {/* Cherry-pick Replication Checkbox */}
                  <button
                    type="button"
                    className={`pr-jira-check-row${replicateEnabled ? " is-checked" : ""}`}
                    onClick={() => setReplicateEnabled((v) => !v)}
                    aria-pressed={replicateEnabled}
                    title={
                      replicateEnabled && selectedReplicateBranches.length > 0
                        ? `Cherry-pick em: ${selectedReplicateBranches.join(", ")}`
                        : "Cria PRs adicionais via cherry-pick para outras branches."
                    }
                  >
                    <span className="checklist-box">
                      {replicateEnabled && <CheckIcon size={11} />}
                    </span>
                    <span>Replicar em outra branch</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {/* Sticky Footer Actions */}
          <footer className="pr-wide-footer">
            <span className="pr-footer-hint">
              {!reviewerId
                ? "Selecione um reviewer para liberar a criação do Pull Request."
                : !signed
                  ? "Marque a assinatura para confirmar a autoria do Pull Request."
                  : !replicateValid
                    ? "Marque pelo menos uma branch abaixo da descrição para replicar."
                    : activeReplicateTargets.length > 0
                      ? `Serão criados ${totalPrCount} PRs (${baseBranch} + cherry-pick em ${activeReplicateTargets.join(", ")}).`
                      : isDraft
                        ? `Será criado em modo Draft para ${baseBranch}.`
                        : `Pronto para abrir o Pull Request para ${baseBranch}.`}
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
                disabled={!canSubmit}
              >
                <GitPullRequestIcon size={13} />
                <span>{submitLabel}</span>
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
