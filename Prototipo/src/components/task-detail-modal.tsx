import { useEffect, useMemo, useState } from "react";
import type {
  Assignee,
  AutomationRule,
  ColumnDef,
  ColumnId,
  Cycle,
  GitHubTriggerEvent,
  NamingConfig,
  Priority,
  PriorityDef,
  RefinementConfig,
  Task,
  TaskActivity,
  TaskSize,
  TaskSizeDef,
  TaskType,
  TaskTypeDef,
} from "../types/kanban";
import { formatDueDateLabel, parseDueDateToIso } from "../utils/date";
import { checkRefinementGate, evaluateReadiness } from "../utils/readiness";
import { formatBranchName, formatCommitMessage } from "../utils/naming";
import {
  AlertTriangleIcon,
  CheckIcon,
  CheckSquareIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  CopyIcon,
  EditIcon,
  GitBranchIcon,
  GitCommitIcon,
  GitMergeIcon,
  GitPullRequestIcon,
  LockIcon,
  MessageSquareIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "./icons";
import { PrioritySignal, TaskTypeBadgeIcon } from "./task-card";
import { UserAvatar } from "./user-avatar";
import { CreatePrModal, type CreatePrPayload } from "./create-pr-modal";
import { TestCasesSection, type BugDraft } from "./test-cases-section";
import { checkTestGate } from "../utils/testing";

const COMMENT_EDIT_WINDOW_MS = 15 * 60 * 1000;

interface TaskDetailModalProps {
  task: Task;
  allTasks?: Task[];
  columns: ColumnDef[];
  assignees: Assignee[];
  cycles: Cycle[];
  cyclesEnabled: boolean;
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  taskSizes: TaskSizeDef[];
  currentUser: Assignee;
  automations: AutomationRule[];
  namingConfig: NamingConfig;
  refinementConfig: RefinementConfig;
  repo: string;
  repoConnected: boolean;
  onClose: () => void;
  onUpdate: (updated: Task) => void;
  onDelete: (taskId: string) => void;
  onSelectTask?: (taskId: string) => void;
  onCreateSubtask?: (parentTask: Task, title: string, done?: boolean) => string;
  onToggleChildDone?: (childTaskId: string) => void;
  onChangeChildColumn?: (childTaskId: string, columnId: ColumnId) => void;
  onChangeChildAssignee?: (childTaskId: string, assigneeId: string) => void;
  onCreateBugFromTest?: (
    origin: Task,
    draft: BugDraft,
  ) => { id: string; code: string } | null;
}

function formatNowLabel() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `Hoje · ${hh}:${mm}`;
}

export function TaskDetailModal({
  task,
  allTasks = [],
  columns,
  assignees,
  cycles,
  cyclesEnabled,
  taskTypes,
  priorities,
  taskSizes,
  currentUser,
  automations,
  namingConfig,
  refinementConfig,
  repo,
  repoConnected,
  onClose,
  onUpdate,
  onDelete,
  onSelectTask,
  onCreateSubtask,
  onToggleChildDone,
  onChangeChildColumn,
  onChangeChildAssignee,
  onCreateBugFromTest,
}: TaskDetailModalProps) {
  const [newCheckLabel, setNewCheckLabel] = useState("");
  const [subtasksOpen, setSubtasksOpen] = useState(true);
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [infoOpen, setInfoOpen] = useState(true);
  const [devOpen, setDevOpen] = useState(false);
  const [devBranchOpen, setDevBranchOpen] = useState(false);
  const [devCommitOpen, setDevCommitOpen] = useState(false);
  const [devPrOpen, setDevPrOpen] = useState(false);
  const [branchCopied, setBranchCopied] = useState(false);
  const [commitCopied, setCommitCopied] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);
  const [branchPermissionError, setBranchPermissionError] = useState<
    string | null
  >(null);
  const [linkingExternalBranch, setLinkingExternalBranch] = useState(false);
  const [externalBranchInput, setExternalBranchInput] = useState("");
  const [prModalOpen, setPrModalOpen] = useState(false);
  const [activityTab, setActivityTab] = useState<"comments" | "history">(
    "comments",
  );
  const [newCommentText, setNewCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  function appendActivity(
    existing: TaskActivity[] | undefined,
    action: string,
  ): TaskActivity[] {
    return [
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorId: currentUser.id,
        action,
        createdAt: formatNowLabel(),
      },
      ...(existing ?? []),
    ];
  }

  const commitMessage = formatCommitMessage(task);

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
  }

  async function handleCopyBranch() {
    if (!task.branch) return;
    await copyToClipboard(task.branch);
    setBranchCopied(true);
    window.setTimeout(() => setBranchCopied(false), 1500);
  }

  async function handleCopyCommitMessage() {
    await copyToClipboard(commitMessage);
    setCommitCopied(true);
    window.setTimeout(() => setCommitCopied(false), 1500);
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !prModalOpen) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, prModalOpen]);

  useEffect(() => {
    setBranchPermissionError(null);
    setAddingSubtask(false);
    setNewCheckLabel("");
    setEditingCommentId(null);
  }, [currentUser.id, task.id]);

  const currentCol = columns.find((c) => c.id === task.columnId);
  const firstColId = columns[0]?.id;
  const doneColId = columns[columns.length - 1]?.id ?? "done";
  const childTasks = allTasks.filter((t) => t.parentId === task.id);
  const parentTask = task.parentId
    ? allTasks.find((t) => t.id === task.parentId)
    : undefined;
  const readiness = evaluateReadiness(task, refinementConfig, childTasks.length);
  const isLockedInBacklog =
    refinementConfig.enabled &&
    !parentTask &&
    task.columnId === firstColId &&
    !readiness.ready;

  function resolveAutomationTarget(
    triggerType: GitHubTriggerEvent,
    fallback: ColumnId,
  ): ColumnId {
    const rule = automations.find(
      (r) => r.triggerType === triggerType && r.enabled,
    );
    if (!rule) return fallback;
    const exists = columns.some((c) => c.id === rule.targetColumn);
    if (!exists) return fallback;
    const gate = checkRefinementGate(
      task,
      rule.targetColumn,
      columns,
      refinementConfig,
      childTasks.length,
    );
    if (!gate.allowed) return fallback;
    const testGate = checkTestGate(task, rule.targetColumn, columns, allTasks);
    return testGate.allowed ? rule.targetColumn : fallback;
  }

  function setChecklistDone(itemId: string, done: boolean) {
    onUpdate({
      ...task,
      checklist: task.checklist.map((item) =>
        item.id === itemId ? { ...item, done } : item,
      ),
    });
  }

  function removeChecklistItem(itemId: string) {
    onUpdate({
      ...task,
      checklist: task.checklist.filter((item) => item.id !== itemId),
    });
  }

  function addChecklistItem(e: React.FormEvent) {
    e.preventDefault();
    const label = newCheckLabel.trim();
    if (!label) return;
    if (onCreateSubtask) {
      onCreateSubtask(task, label, false);
    } else {
      onUpdate({
        ...task,
        checklist: [
          ...task.checklist,
          { id: `chk-${Date.now()}`, label, done: false },
        ],
      });
    }
    setNewCheckLabel("");
    setAddingSubtask(false);
  }

  function openLegacyChecklistAsChild(item: {
    id: string;
    label: string;
    done: boolean;
  }) {
    if (!onCreateSubtask || !onSelectTask) return;
    const newId = onCreateSubtask(task, item.label, item.done);
    onUpdate({
      ...task,
      checklist: task.checklist.filter((c) => c.id !== item.id),
    });
    onSelectTask(newId);
  }

  function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    const content = newCommentText.trim();
    if (!content) return;
    const ts = Date.now();
    setNowMs(ts);
    onUpdate({
      ...task,
      comments: [
        ...(task.comments ?? []),
        {
          id: `cm-${ts}`,
          authorId: currentUser.id,
          content,
          createdAt: formatNowLabel(),
          createdAtMs: ts,
        },
      ],
    });
    setNewCommentText("");
  }

  function getCommentRemainingMin(createdAtMs?: number): number {
    if (!createdAtMs) return 0;
    const remaining = COMMENT_EDIT_WINDOW_MS - (nowMs - createdAtMs);
    if (remaining <= 0) return 0;
    return Math.ceil(remaining / 60000);
  }

  function handleSaveCommentEdit(commentId: string) {
    const trimmed = editingCommentText.trim();
    if (!trimmed) return;
    onUpdate({
      ...task,
      comments: (task.comments ?? []).map((c) =>
        c.id === commentId
          ? { ...c, content: trimmed, editedAt: formatNowLabel() }
          : c,
      ),
    });
    setEditingCommentId(null);
    setEditingCommentText("");
  }

  function handleDeleteComment(commentId: string) {
    onUpdate({
      ...task,
      comments: (task.comments ?? []).filter((c) => c.id !== commentId),
    });
  }

  function handleToggleBlock() {
    if (task.blocked) {
      onUpdate({
        ...task,
        blocked: undefined,
        activities: [
          {
            id: `act-${Date.now()}`,
            actorId: currentUser.id,
            action: "removeu o bloqueio do card",
            createdAt: formatNowLabel(),
          },
          ...(task.activities ?? []),
        ],
      });
    } else {
      onUpdate({
        ...task,
        blocked: {
          reasonType: "dependency",
          blockedAt: formatNowLabel(),
        },
        activities: [
          {
            id: `act-${Date.now()}`,
            actorId: currentUser.id,
            action: "bloqueou o card (Dependência)",
            createdAt: formatNowLabel(),
          },
          ...(task.activities ?? []),
        ],
      });
    }
  }

  function createBranch() {
    if (!repoConnected) {
      setBranchPermissionError(
        "Nenhum repositório GitHub conectado ao projeto. Conecte em Automações & GitHub ou vincule uma branch externa abaixo.",
      );
      setLinkingExternalBranch(true);
      return;
    }

    if (!currentUser.isRepoCollaborator) {
      const handle = currentUser.githubUsername
        ? ` (@${currentUser.githubUsername})`
        : "";
      setBranchPermissionError(
        `${currentUser.name}${handle} não faz parte dos colaboradores com permissão de escrita em ${repo} e não pode criar branches pela plataforma. Você pode criar a branch por fora e vincular a referência abaixo para que os webhooks acompanhem o card.`,
      );
      setLinkingExternalBranch(true);
      return;
    }

    setBranchPermissionError(null);
    const branch = formatBranchName(
      { code: task.code, title: task.title, type: task.type },
      namingConfig,
    );
    const nextColId = resolveAutomationTarget("branch_created", task.columnId);
    onUpdate({
      ...task,
      branch,
      columnId: nextColId,
      activities: appendActivity(
        task.activities,
        `criou a branch ${branch}`,
      ),
    });
  }

  function linkExternalBranchName(branchName: string) {
    const cleaned = branchName.trim();
    if (!cleaned) return;
    setBranchPermissionError(null);
    onUpdate({
      ...task,
      branch: cleaned,
      columnId: resolveAutomationTarget("branch_created", task.columnId),
      activities: appendActivity(
        task.activities,
        `vinculou a branch externa ${cleaned}`,
      ),
    });
    setExternalBranchInput("");
    setLinkingExternalBranch(false);
  }

  function handleLinkExternalBranch(e: React.FormEvent) {
    e.preventDefault();
    linkExternalBranchName(externalBranchInput);
  }

  const githubBranchesList = useMemo(() => {
    const suggested = formatBranchName(
      { code: task.code, title: task.title, type: task.type },
      namingConfig,
    );
    const seen = new Set<string>();
    const items: Array<{
      name: string;
      meta: string;
      linkedCode?: string;
    }> = [];

    const addBranch = (name: string, meta: string, linkedCode?: string) => {
      if (!name || seen.has(name)) return;
      seen.add(name);
      items.push({ name, meta, linkedCode });
    };

    const usedByOther = new Map<string, string>();
    for (const t of allTasks) {
      if (t.id !== task.id && t.branch) {
        usedByOther.set(t.branch, t.code);
      }
    }

    if (repoConnected) {
      addBranch(suggested, "Sugerida para este card", usedByOther.get(suggested));
      const slug = task.code.toLowerCase();
      addBranch(`feat/${slug}-external-impl`, "Atualizada há 14 min");
      addBranch(`fix/${slug}-hotfix`, "Atualizada há 1 h");
      for (const [bName, code] of usedByOther.entries()) {
        addBranch(bName, `Vinculada em ${code}`, code);
      }
      addBranch("feat/oauth-github-sync", "@rafael · há 2 h");
      addBranch("fix/webhook-retry-backoff", "@camila · ontem");
      addBranch("chore/ci-docker-cache", "@lucas · há 3 d");
      addBranch("develop", "Branch de desenvolvimento");
      addBranch("homol", "Branch de homologação");
      addBranch("staging", "Branch de staging");
      addBranch("main", "Branch principal");
    } else {
      for (const [bName, code] of usedByOther.entries()) {
        addBranch(bName, `Vinculada em ${code}`, code);
      }
    }

    const q = externalBranchInput.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (b) =>
        b.name.toLowerCase().includes(q) || b.meta.toLowerCase().includes(q),
    );
  }, [allTasks, externalBranchInput, namingConfig, repoConnected, task.code, task.id, task.title, task.type]);

  function handleConfirmCreatePr(payload: CreatePrPayload) {
    const prNumber = 44 + Math.floor(Math.random() * 20);
    const cherryNote =
      payload.replicateTargetBranches.length > 0
        ? ` + cherry-pick em ${payload.replicateTargetBranches.join(", ")}`
        : "";
    onUpdate({
      ...task,
      branch:
        task.branch ||
        formatBranchName(
          { code: task.code, title: task.title, type: task.type },
          namingConfig,
        ),
      pr: {
        number: prNumber,
        status: "open",
        isDraft: payload.isDraft,
        baseBranch: payload.baseBranch,
        title: payload.title,
        description: payload.description,
        reviewerId: payload.reviewerId,
        authorId: payload.authorId,
        signedByAuthor: payload.signedByAuthor,
        replicatedPrs:
          payload.replicateTargetBranches.length > 0
            ? payload.replicateTargetBranches.map((targetBranch, idx) => ({
                number: prNumber + idx + 1,
                targetBranch,
                status: "open" as const,
                isDraft: payload.isDraft,
              }))
            : undefined,
      },
      columnId: resolveAutomationTarget("pr_opened", task.columnId),
      activities: appendActivity(
        task.activities,
        `abriu o PR #${prNumber}${payload.isDraft ? " (Draft)" : ""} para ${payload.baseBranch}${cherryNote}`,
      ),
    });
  }

  function markPrReadyForReview() {
    if (!task.pr) return;
    onUpdate({
      ...task,
      pr: { ...task.pr, isDraft: false },
      activities: appendActivity(
        task.activities,
        `marcou o PR #${task.pr.number} como pronto para review`,
      ),
    });
  }

  function markReplicatedPrReady(prNumber: number) {
    if (!task.pr?.replicatedPrs) return;
    onUpdate({
      ...task,
      pr: {
        ...task.pr,
        replicatedPrs: task.pr.replicatedPrs.map((item) =>
          item.number === prNumber ? { ...item, isDraft: false } : item,
        ),
      },
      activities: appendActivity(
        task.activities,
        `marcou o PR replicado #${prNumber} como pronto para review`,
      ),
    });
  }

  function mergeReplicatedPr(prNumber: number) {
    if (!task.pr?.replicatedPrs) return;
    onUpdate({
      ...task,
      pr: {
        ...task.pr,
        replicatedPrs: task.pr.replicatedPrs.map((item) =>
          item.number === prNumber
            ? { ...item, status: "merged", isDraft: false }
            : item,
        ),
      },
      activities: appendActivity(
        task.activities,
        `mergeou o PR replicado #${prNumber}`,
      ),
    });
  }

  function mergePullRequest() {
    if (!task.pr) return;
    onUpdate({
      ...task,
      pr: { ...task.pr, status: "merged", isDraft: false },
      columnId: resolveAutomationTarget("pr_merged", task.columnId),
      activities: appendActivity(
        task.activities,
        `mergeou o PR #${task.pr.number}`,
      ),
    });
  }

  const doneCount =
    task.checklist.filter((c) => c.done).length +
    childTasks.filter((c) => c.columnId === doneColId).length;
  const totalCount = task.checklist.length + childTasks.length;
  const progressPct =
    totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="overlay-backdrop overlay-center" onClick={onClose}>
      <div
        className="task-detail-modal jira-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes de ${task.code}`}
      >
        {/* Jira-style Modal Top Header with Breadcrumb */}
        <header className="detail-modal-header jira-modal-header">
          <div className="jira-breadcrumb-row">
            {parentTask ? (
              <>
                <button
                  type="button"
                  className="jira-crumb-link"
                  onClick={() => onSelectTask?.(parentTask.id)}
                  title={`Voltar para ${parentTask.code} — ${parentTask.title}`}
                >
                  <TaskTypeBadgeIcon
                    type={parentTask.type}
                    taskTypes={taskTypes}
                  />
                  <span>{parentTask.code}</span>
                </button>
                <span className="jira-crumb-sep">/</span>
                <span className="jira-crumb-current">
                  <span className="jira-subtask-badge-icon">
                    <CheckSquareIcon size={12} />
                  </span>
                  <span>{task.code}</span>
                </span>
              </>
            ) : (
              <>
                <span className="jira-crumb-current">
                  <TaskTypeBadgeIcon type={task.type} taskTypes={taskTypes} />
                  <span>{task.code}</span>
                </span>
                {refinementConfig.enabled &&
                  readiness.total > 0 &&
                  task.columnId === firstColId && (
                    <span
                      className={`header-readiness-pill${readiness.ready ? " is-ready" : ""}`}
                      title={
                        readiness.ready
                          ? "Refinamento completo — pronta para avançar"
                          : `Falta: ${readiness.missing.join(", ")}`
                      }
                    >
                      <span className="header-readiness-track">
                        <span
                          className="header-readiness-fill"
                          style={{
                            width: `${Math.round((readiness.score / readiness.total) * 100)}%`,
                          }}
                        />
                      </span>
                      <span>
                        {readiness.score}/{readiness.total}
                      </span>
                    </span>
                  )}
              </>
            )}
          </div>

          <div className="drawer-header-actions">
            <button
              type="button"
              className={`icon-btn jira-lock-btn${task.blocked ? " is-blocked" : ""}`}
              title={
                task.blocked
                  ? "Card bloqueado — clique para desbloquear"
                  : "Bloquear card"
              }
              aria-label={task.blocked ? "Desbloquear card" : "Bloquear card"}
              onClick={handleToggleBlock}
            >
              <LockIcon size={15} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              title={task.parentId ? "Excluir subtarefa" : "Excluir tarefa"}
              onClick={() => onDelete(task.id)}
            >
              <TrashIcon size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              title="Fechar (Esc)"
              onClick={onClose}
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </header>

        {/* 2-Column Jira Body */}
        <div className="detail-modal-grid jira-modal-grid">
          {/* Left Column: Title, Description, Subtasks Table, Activity */}
          <div className="detail-modal-main jira-main-col">
            <input
              className="detail-title-input jira-title-input"
              value={task.title}
              onChange={(e) => onUpdate({ ...task, title: e.target.value })}
              aria-label="Título da tarefa"
            />

            <section className="jira-section">
              <label
                className="jira-section-heading"
                htmlFor="task-desc-modal"
              >
                Descrição
              </label>
              <textarea
                id="task-desc-modal"
                className="drawer-textarea jira-desc-textarea"
                rows={3}
                value={task.description}
                onChange={(e) =>
                  onUpdate({ ...task, description: e.target.value })
                }
                placeholder="Editar descrição..."
              />
            </section>

            {/* Subtasks Section (Jira table style, only on parent cards) */}
            {!parentTask && (
              <section className="jira-section">
                <div className="jira-section-header">
                  <button
                    type="button"
                    className="jira-collapse-title"
                    onClick={() => setSubtasksOpen((v) => !v)}
                  >
                    {subtasksOpen ? (
                      <ChevronDownIcon size={14} />
                    ) : (
                      <ChevronRightIcon size={14} />
                    )}
                    <span>Subtarefas</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Adicionar subtarefa"
                    aria-label="Adicionar subtarefa"
                    onClick={() => {
                      setSubtasksOpen(true);
                      setAddingSubtask(true);
                    }}
                  >
                    <PlusIcon size={14} />
                  </button>
                </div>

                {subtasksOpen && (
                  <div className="jira-subtasks-body">
                    <div className="jira-progress-row">
                      <div className="checklist-progress-track">
                        <div
                          className="checklist-progress-fill"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="drawer-check-progress">
                        {progressPct}% concluído
                      </span>
                    </div>

                    {totalCount > 0 && (
                      <div className="jira-subtasks-table-wrap">
                        <table className="jira-subtasks-table">
                          <thead>
                            <tr>
                              <th>Ticket</th>
                              <th className="jira-col-prio">Prio.</th>
                              <th className="jira-col-resp">Resp.</th>
                              <th className="jira-col-status">Status</th>
                              <th className="jira-col-act" />
                            </tr>
                          </thead>
                          <tbody>
                            {childTasks.map((child) => {
                              const childAssignee = assignees.find(
                                (a) => a.id === child.assigneeId,
                              );
                              return (
                                <tr key={child.id}>
                                  <td>
                                    <button
                                      type="button"
                                      className="jira-ticket-row-btn"
                                      onClick={() => onSelectTask?.(child.id)}
                                      title={`Abrir ${child.code} — ${child.title}`}
                                    >
                                      <span className="jira-subtask-badge-icon">
                                        <CheckSquareIcon size={11} />
                                      </span>
                                      <span className="jira-ticket-link">
                                        {child.code}
                                      </span>
                                      <span
                                        className={`jira-ticket-title${
                                          child.columnId === doneColId
                                            ? " is-done"
                                            : ""
                                        }`}
                                      >
                                        {child.title}
                                      </span>
                                    </button>
                                  </td>
                                  <td>
                                    <PrioritySignal
                                      priority={child.priority}
                                      priorities={priorities}
                                    />
                                  </td>
                                  <td>
                                    <div
                                      className="jira-subtask-resp-wrap"
                                      title={
                                        childAssignee
                                          ? `${childAssignee.name} (clique para alterar)`
                                          : "Alterar responsável"
                                      }
                                    >
                                      <UserAvatar user={childAssignee} />
                                      {onChangeChildAssignee && (
                                        <select
                                          className="jira-subtask-resp-select"
                                          aria-label={`Responsável de ${child.code}`}
                                          value={child.assigneeId}
                                          onChange={(e) =>
                                            onChangeChildAssignee(
                                              child.id,
                                              e.target.value,
                                            )
                                          }
                                        >
                                          {assignees.map((person) => (
                                            <option
                                              key={person.id}
                                              value={person.id}
                                            >
                                              {person.name}
                                            </option>
                                          ))}
                                        </select>
                                      )}
                                    </div>
                                  </td>
                                  <td>
                                    {onChangeChildColumn ? (
                                      <select
                                        className="jira-inline-status-select"
                                        aria-label={`Status de ${child.code}`}
                                        value={child.columnId}
                                        onChange={(e) =>
                                          onChangeChildColumn(
                                            child.id,
                                            e.target.value as ColumnId,
                                          )
                                        }
                                      >
                                        {columns.map((c) => (
                                          <option key={c.id} value={c.id}>
                                            {c.title}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <span className="subtask-status-chip">
                                        {columns.find(
                                          (c) => c.id === child.columnId,
                                        )?.title ?? child.columnId}
                                      </span>
                                    )}
                                  </td>
                                  <td className="jira-col-act">
                                    <button
                                      type="button"
                                      className="checklist-remove-btn"
                                      onClick={() => onDelete(child.id)}
                                      title="Excluir subtarefa"
                                      aria-label="Excluir subtarefa"
                                    >
                                      <CloseIcon size={12} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}

                            {task.checklist.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <button
                                    type="button"
                                    className="jira-ticket-row-btn"
                                    onClick={() =>
                                      openLegacyChecklistAsChild(item)
                                    }
                                    title="Abrir subtarefa"
                                  >
                                    <span className="jira-subtask-badge-icon">
                                      <CheckSquareIcon size={11} />
                                    </span>
                                    <span
                                      className={`jira-ticket-title${
                                        item.done ? " is-done" : ""
                                      }`}
                                    >
                                      {item.label}
                                    </span>
                                  </button>
                                </td>
                                <td>
                                  <PrioritySignal
                                    priority={task.priority}
                                    priorities={priorities}
                                  />
                                </td>
                                <td>
                                  <UserAvatar
                                    user={assignees.find(
                                      (a) => a.id === task.assigneeId,
                                    )}
                                  />
                                </td>
                                <td>
                                  <select
                                    className="jira-inline-status-select"
                                    aria-label={`Status de ${item.label}`}
                                    value={item.done ? "done" : "todo"}
                                    onChange={(e) =>
                                      setChecklistDone(
                                        item.id,
                                        e.target.value === "done",
                                      )
                                    }
                                  >
                                    <option value="todo">
                                      {columns[1]?.title ?? "A Fazer"}
                                    </option>
                                    <option value="done">
                                      {columns[columns.length - 1]?.title ??
                                        "Concluído"}
                                    </option>
                                  </select>
                                </td>
                                <td className="jira-col-act">
                                  <button
                                    type="button"
                                    className="checklist-remove-btn"
                                    onClick={() => removeChecklistItem(item.id)}
                                    title="Remover subtarefa"
                                    aria-label="Remover subtarefa"
                                  >
                                    <CloseIcon size={12} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {(addingSubtask || totalCount === 0) && (
                      <form
                        className="checklist-add-form"
                        onSubmit={addChecklistItem}
                      >
                        <input
                          type="text"
                          autoFocus={addingSubtask}
                          value={newCheckLabel}
                          onChange={(e) => setNewCheckLabel(e.target.value)}
                          placeholder="Adicionar subtarefa..."
                        />
                        <button type="submit" className="primary-btn quick-add-submit">
                          Criar
                        </button>
                        {totalCount > 0 && (
                          <button
                            type="button"
                            className="secondary-btn quick-add-submit"
                            onClick={() => {
                              setAddingSubtask(false);
                              setNewCheckLabel("");
                            }}
                          >
                            Cancelar
                          </button>
                        )}
                      </form>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Casos de teste (QA) */}
            {!task.parentId && (
              <TestCasesSection
                task={task}
                allTasks={allTasks}
                columns={columns}
                assignees={assignees}
                priorities={priorities}
                currentUser={currentUser}
                onUpdate={onUpdate}
                onSelectTask={onSelectTask}
                onCreateBugFromTest={onCreateBugFromTest}
              />
            )}

            {/* Activity Section (Comments & History) */}
            <section className="jira-section activity-section">
              <div className="jira-activity-head">
                <span className="jira-section-heading">Atividade</span>
                <div className="activity-tabs">
                  <button
                    type="button"
                    className={`activity-tab-btn${
                      activityTab === "comments" ? " is-active" : ""
                    }`}
                    onClick={() => setActivityTab("comments")}
                  >
                    <MessageSquareIcon size={12} />
                    <span>Comentários ({(task.comments ?? []).length})</span>
                  </button>
                  <button
                    type="button"
                    className={`activity-tab-btn${
                      activityTab === "history" ? " is-active" : ""
                    }`}
                    onClick={() => setActivityTab("history")}
                  >
                    <ClockIcon size={12} />
                    <span>Histórico ({(task.activities ?? []).length})</span>
                  </button>
                </div>
              </div>

              {activityTab === "comments" ? (
                <div className="comments-pane">
                  {(task.comments ?? []).length === 0 ? (
                    <p className="activity-empty">
                      Nenhum comentário ainda. Use este espaço para alinhamentos
                      técnicos da demanda.
                    </p>
                  ) : (
                    <div className="comments-list">
                      {(task.comments ?? []).map((comment) => {
                        const author = assignees.find(
                          (a) => a.id === comment.authorId,
                        );
                        const remainingMin = getCommentRemainingMin(
                          comment.createdAtMs,
                        );
                        const canModify =
                          comment.authorId === currentUser.id &&
                          remainingMin > 0;
                        const isEditingThis = editingCommentId === comment.id;
                        return (
                          <div key={comment.id} className="comment-card">
                            <div className="comment-card-top">
                              <div className="comment-author-row">
                                <UserAvatar user={author} />
                                <strong>{author?.name ?? "Membro"}</strong>
                                <span className="comment-time">
                                  {comment.createdAt}
                                  {comment.editedAt ? " · editado" : ""}
                                </span>
                                {canModify && (
                                  <span
                                    className="comment-window-pill"
                                    title="Você pode editar ou excluir este comentário dentro de 15 minutos após o envio"
                                  >
                                    {remainingMin} min
                                  </span>
                                )}
                              </div>
                              {canModify && !isEditingThis && (
                                <div className="comment-actions-row">
                                  <button
                                    type="button"
                                    className="checklist-remove-btn comment-del-btn"
                                    title="Editar comentário"
                                    aria-label="Editar comentário"
                                    onClick={() => {
                                      setEditingCommentId(comment.id);
                                      setEditingCommentText(comment.content);
                                    }}
                                  >
                                    <EditIcon size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    className="checklist-remove-btn comment-del-btn"
                                    title="Excluir comentário"
                                    aria-label="Excluir comentário"
                                    onClick={() =>
                                      handleDeleteComment(comment.id)
                                    }
                                  >
                                    <TrashIcon size={12} />
                                  </button>
                                </div>
                              )}
                            </div>
                            {isEditingThis ? (
                              <div className="comment-edit-box">
                                <textarea
                                  className="drawer-textarea"
                                  rows={2}
                                  autoFocus
                                  value={editingCommentText}
                                  onChange={(e) =>
                                    setEditingCommentText(e.target.value)
                                  }
                                />
                                <div className="comment-composer-actions">
                                  <button
                                    type="button"
                                    className="secondary-btn credential-btn"
                                    onClick={() => {
                                      setEditingCommentId(null);
                                      setEditingCommentText("");
                                    }}
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    className="primary-btn credential-btn"
                                    onClick={() =>
                                      handleSaveCommentEdit(comment.id)
                                    }
                                  >
                                    Salvar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="comment-body">{comment.content}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form
                    className="comment-composer"
                    onSubmit={handleAddComment}
                  >
                    <textarea
                      className="drawer-textarea"
                      rows={2}
                      value={newCommentText}
                      onChange={(e) => setNewCommentText(e.target.value)}
                      placeholder={`Adicionar comentário como ${currentUser.name}...`}
                    />
                    <div className="comment-composer-actions">
                      <button
                        type="submit"
                        className="primary-btn quick-add-submit"
                        disabled={!newCommentText.trim()}
                      >
                        Comentar
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="history-pane">
                  {(task.activities ?? []).length === 0 ? (
                    <p className="activity-empty">
                      Nenhuma movimentação registrada nesta demanda ainda.
                    </p>
                  ) : (
                    <div className="history-list">
                      {(task.activities ?? []).map((item) => {
                        const actor = assignees.find(
                          (a) => a.id === item.actorId,
                        );
                        return (
                          <div key={item.id} className="history-item">
                            <span className="history-dot" />
                            <div className="history-text">
                              <strong>{actor?.name ?? "Sistema"}</strong>{" "}
                              {item.action}
                            </div>
                            <span className="history-time">
                              {item.createdAt}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Status Button + Informações Accordion + Desenvolvimento Accordion (Jira Style) */}
          <aside className="detail-modal-aside jira-aside-col">
            <div className="jira-status-toolbar">
              <select
                className="jira-status-hero-select"
                aria-label="Status da demanda"
                value={task.columnId}
                onChange={(e) => {
                  const nextCol = e.target.value as ColumnId;
                  const gate = checkRefinementGate(
                    task,
                    nextCol,
                    columns,
                    refinementConfig,
                    childTasks.length,
                  );
                  if (!gate.allowed) return;
                  if (!checkTestGate(task, nextCol, columns, allTasks).allowed) return;
                  const fromTitle =
                    columns.find((c) => c.id === task.columnId)?.title ??
                    task.columnId;
                  const toTitle =
                    columns.find((c) => c.id === nextCol)?.title ?? nextCol;
                  onUpdate({
                    ...task,
                    columnId: nextCol,
                    activities: appendActivity(
                      task.activities,
                      `moveu de ${fromTitle} para ${toTitle}`,
                    ),
                  });
                }}
              >
                {columns.map((col) => {
                  const optionBlocked =
                    isLockedInBacklog && col.id !== firstColId;
                  const testsBlocked = !checkTestGate(task, col.id, columns, allTasks).allowed;
                  return (
                    <option
                      key={col.id}
                      value={col.id}
                      disabled={optionBlocked || testsBlocked}
                    >
                      {optionBlocked
                        ? `${col.title} (refinar)`
                        : testsBlocked
                          ? `${col.title} (testes pendentes)`
                          : col.title}
                    </option>
                  );
                })}
              </select>
            </div>

            {task.blocked && (
              <div className="block-config-box">
                <label className="drawer-field">
                  <span>Motivo do bloqueio</span>
                  <select
                    value={task.blocked.reasonType}
                    onChange={(e) =>
                      onUpdate({
                        ...task,
                        blocked: {
                          ...task.blocked!,
                          reasonType: e.target.value as
                            | "dependency"
                            | "priority",
                        },
                      })
                    }
                  >
                    <option value="dependency">Dependência</option>
                    <option value="priority">Prioridade</option>
                  </select>
                </label>

                {task.blocked.reasonType === "dependency" && (
                  <label className="drawer-field">
                    <span>Tarefa bloqueadora (opcional)</span>
                    <select
                      value={task.blocked.blockingTaskId ?? ""}
                      onChange={(e) =>
                        onUpdate({
                          ...task,
                          blocked: {
                            ...task.blocked!,
                            blockingTaskId: e.target.value || undefined,
                          },
                        })
                      }
                    >
                      <option value="">Nenhuma selecionada</option>
                      {allTasks
                        .filter((t) => t.id !== task.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.code} — {t.title}
                          </option>
                        ))}
                    </select>
                  </label>
                )}

                <label className="drawer-field">
                  <span>Observação (opcional)</span>
                  <input
                    type="text"
                    value={task.blocked.note ?? ""}
                    onChange={(e) =>
                      onUpdate({
                        ...task,
                        blocked: {
                          ...task.blocked!,
                          note: e.target.value,
                        },
                      })
                    }
                    placeholder="Ex: Aguardando API de pagamentos"
                  />
                </label>
              </div>
            )}

            {/* Accordion 1: Informações */}
            <div className="jira-accordion-card">
              <button
                type="button"
                className="jira-accordion-head"
                onClick={() => setInfoOpen((v) => !v)}
              >
                <span className="jira-accordion-title">
                  {infoOpen ? (
                    <ChevronDownIcon size={14} />
                  ) : (
                    <ChevronRightIcon size={14} />
                  )}
                  <span>Informações</span>
                </span>
              </button>

              {infoOpen && (
                <div className="jira-accordion-body">
                  <div className="jira-info-grid">
                    <span className="jira-info-label">Dev</span>
                    <div className="jira-info-val-stack">
                      <div className="jira-select-box">
                        <UserAvatar
                          user={assignees.find((a) => a.id === task.assigneeId)}
                        />
                        <select
                          className="jira-prop-select"
                          aria-label="Dev (responsável pelo desenvolvimento)"
                          value={task.assigneeId}
                          onChange={(e) =>
                            onUpdate({ ...task, assigneeId: e.target.value })
                          }
                        >
                          {assignees.map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDownIcon size={12} className="jira-select-caret" />
                      </div>
                      {task.assigneeId !== currentUser.id && (
                        <button
                          type="button"
                          className="jira-assign-me-btn"
                          onClick={() =>
                            onUpdate({ ...task, assigneeId: currentUser.id })
                          }
                        >
                          Atribuir a mim
                        </button>
                      )}
                    </div>

                    <span className="jira-info-label">Code review</span>
                    <div className="jira-info-val-stack">
                      <div className="jira-select-box">
                        {task.reviewerId && (
                          <UserAvatar
                            user={assignees.find((a) => a.id === task.reviewerId)}
                          />
                        )}
                        <select
                          className="jira-prop-select"
                          aria-label="Code review (quem revisa o PR)"
                          value={task.reviewerId ?? ""}
                          onChange={(e) =>
                            onUpdate({
                              ...task,
                              reviewerId: e.target.value || undefined,
                            })
                          }
                        >
                          <option value="">Não definido</option>
                          {assignees.map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDownIcon size={12} className="jira-select-caret" />
                      </div>
                      {task.reviewerId && task.reviewerId === task.assigneeId && (
                        <span className="jira-role-hint">
                          Quem revisa não deveria ser quem desenvolveu.
                        </span>
                      )}
                    </div>

                    <span className="jira-info-label">QA</span>
                    <div className="jira-info-val-stack">
                      <div className="jira-select-box">
                        {task.qaId && (
                          <UserAvatar
                            user={assignees.find((a) => a.id === task.qaId)}
                          />
                        )}
                        <select
                          className="jira-prop-select"
                          aria-label="QA (quem testa depois do code review)"
                          value={task.qaId ?? ""}
                          onChange={(e) =>
                            onUpdate({
                              ...task,
                              qaId: e.target.value || undefined,
                            })
                          }
                        >
                          <option value="">Não definido</option>
                          {assignees.map((person) => (
                            <option key={person.id} value={person.id}>
                              {person.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDownIcon size={12} className="jira-select-caret" />
                      </div>
                      {task.qaId && task.qaId === task.assigneeId && (
                        <span className="jira-role-hint">
                          O ideal é que o QA não seja quem desenvolveu.
                        </span>
                      )}
                    </div>

                    {parentTask && (
                      <>
                        <span className="jira-info-label">Pai</span>
                        <div>
                          <button
                            type="button"
                            className="jira-parent-chip-btn"
                            onClick={() => onSelectTask?.(parentTask.id)}
                            title={parentTask.title}
                          >
                            <TaskTypeBadgeIcon
                              type={parentTask.type}
                              taskTypes={taskTypes}
                            />
                            <span className="jira-parent-chip-code">
                              {parentTask.code}
                            </span>
                            <span className="jira-parent-chip-title">
                              {parentTask.title}
                            </span>
                          </button>
                        </div>
                      </>
                    )}

                    <span className="jira-info-label">Tipo</span>
                    <div className="jira-select-box">
                      <TaskTypeBadgeIcon
                        type={task.type}
                        taskTypes={taskTypes}
                      />
                      <select
                        className="jira-prop-select"
                        aria-label="Tipo"
                        value={task.type}
                        onChange={(e) =>
                          onUpdate({ ...task, type: e.target.value as TaskType })
                        }
                      >
                        {taskTypes.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>

                    <span className="jira-info-label">Prioridade</span>
                    <div className="jira-select-box">
                      <PrioritySignal
                        priority={task.priority}
                        priorities={priorities}
                      />
                      <select
                        className="jira-prop-select"
                        aria-label="Prioridade"
                        value={task.priority}
                        onChange={(e) =>
                          onUpdate({
                            ...task,
                            priority: e.target.value as Priority,
                          })
                        }
                      >
                        {priorities.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>

                    <span className="jira-info-label">Estimativa</span>
                    <div className="jira-select-box">
                      <select
                        className="jira-prop-select"
                        aria-label="Estimativa"
                        value={task.size ?? ""}
                        onChange={(e) =>
                          onUpdate({
                            ...task,
                            size: (e.target.value || undefined) as
                              | TaskSize
                              | undefined,
                          })
                        }
                      >
                        <option value="">Sem estimativa</option>
                        {taskSizes.map((sz) => (
                          <option key={sz.id} value={sz.id}>
                            {sz.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon size={12} className="jira-select-caret" />
                    </div>

                    {cyclesEnabled && (
                      <>
                        <span className="jira-info-label">Sprint</span>
                        <div className="jira-select-box">
                          <select
                            className="jira-prop-select"
                            aria-label="Sprint"
                            value={task.cycleId ?? ""}
                            onChange={(e) =>
                              onUpdate({
                                ...task,
                                cycleId: e.target.value || undefined,
                              })
                            }
                          >
                            <option value="">Sem ciclo</option>
                            {cycles.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                                {c.status === "active"
                                  ? " (Ativo)"
                                  : c.status === "completed"
                                    ? " (Concluído)"
                                    : ""}
                              </option>
                            ))}
                          </select>
                          <ChevronDownIcon
                            size={12}
                            className="jira-select-caret"
                          />
                        </div>
                      </>
                    )}

                    <span className="jira-info-label">Data de entrega</span>
                    <div className="jira-select-box">
                      <input
                        type="date"
                        className="jira-prop-date"
                        aria-label="Data de entrega"
                        value={parseDueDateToIso(task.dueDate)}
                        onChange={(e) => {
                          const iso = e.target.value;
                          onUpdate({
                            ...task,
                            dueDate: iso ? formatDueDateLabel(iso) : "Sem data",
                          });
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Accordion 2: Desenvolvimento (GitHub branches & PRs) */}
            <div className="jira-accordion-card">
              <button
                type="button"
                className="jira-accordion-head"
                onClick={() => setDevOpen((v) => !v)}
              >
                <span className="jira-accordion-title">
                  {devOpen ? (
                    <ChevronDownIcon size={14} />
                  ) : (
                    <ChevronRightIcon size={14} />
                  )}
                  <span>Desenvolvimento</span>
                </span>
                {!devOpen && (task.pr || task.branch) && (
                  <span className="jira-accordion-summary">
                    {task.pr ? `PR #${task.pr.number}` : "Branch"}
                  </span>
                )}
              </button>

              {devOpen && (
                <div className="jira-accordion-body jira-dev-list-body">
                  {/* Action 1: Branch */}
                  <div className="jira-dev-item">
                    <button
                      type="button"
                      className="jira-dev-action-row"
                      onClick={() => setDevBranchOpen((v) => !v)}
                    >
                      <span className="jira-dev-action-left">
                        <GitBranchIcon size={14} />
                        <span>
                          {task.branch ? "Branch vinculada" : "Criar branch"}
                        </span>
                      </span>
                      <ChevronDownIcon
                        size={13}
                        className={`jira-dev-chevron${devBranchOpen ? " is-open" : ""}`}
                      />
                    </button>

                    {devBranchOpen && (
                      <div className="jira-dev-subbox">
                        <span className="jira-dev-sub-label">
                          {task.branch
                            ? "BRANCH VINCULADA"
                            : "CRIAR E CONFERIR NOVA RAMIFICAÇÃO GIT"}
                        </span>
                        <div className="jira-dev-copy-row">
                          <code className="jira-dev-copy-field">
                            {task.branch
                              ? task.branch
                              : `git checkout -b ${formatBranchName(
                                  {
                                    code: task.code,
                                    title: task.title,
                                    type: task.type,
                                  },
                                  namingConfig,
                                )}`}
                          </code>
                          <button
                            type="button"
                            className={`jira-dev-copy-square-btn${branchCopied ? " is-copied" : ""}`}
                            title={
                              branchCopied ? "Copiado!" : "Copiar para área de transferência"
                            }
                            onClick={async () => {
                              const text = task.branch
                                ? task.branch
                                : `git checkout -b ${formatBranchName(
                                    {
                                      code: task.code,
                                      title: task.title,
                                      type: task.type,
                                    },
                                    namingConfig,
                                  )}`;
                              await copyToClipboard(text);
                              setBranchCopied(true);
                              window.setTimeout(
                                () => setBranchCopied(false),
                                1500,
                              );
                            }}
                          >
                            {branchCopied ? (
                              <CheckIcon size={13} />
                            ) : (
                              <CopyIcon size={13} />
                            )}
                          </button>
                        </div>

                        {!task.branch && (
                          <div className="detail-git-item">
                            <button
                              type="button"
                              className="secondary-btn full-width-btn"
                              onClick={createBranch}
                            >
                              <GitBranchIcon size={13} />
                              Criar branch vinculada
                            </button>

                            {branchPermissionError && (
                              <div className="branch-perm-alert" role="alert">
                                <AlertTriangleIcon
                                  size={14}
                                  className="branch-perm-icon"
                                />
                                <span>{branchPermissionError}</span>
                              </div>
                            )}

                            {linkingExternalBranch ? (
                              <form
                                className="external-branch-form jira-branch-picker"
                                onSubmit={handleLinkExternalBranch}
                              >
                                <div className="jira-branch-picker-search">
                                  <SearchIcon
                                    size={12}
                                    className="control-icon"
                                  />
                                  <input
                                    type="text"
                                    value={externalBranchInput}
                                    onChange={(e) =>
                                      setExternalBranchInput(e.target.value)
                                    }
                                    placeholder={
                                      repoConnected
                                        ? `Buscar branch em ${repo}...`
                                        : "Digite o nome da branch..."
                                    }
                                    aria-label="Buscar ou selecionar branch do GitHub"
                                    autoFocus
                                  />
                                </div>

                                {repoConnected ? (
                                  <div
                                    className="jira-branch-picker-list"
                                    role="listbox"
                                    aria-label={`Branches do repositório ${repo}`}
                                  >
                                    {githubBranchesList.length > 0 ? (
                                      githubBranchesList.map((item) => {
                                        const isSelected =
                                          externalBranchInput.trim() ===
                                          item.name;
                                        return (
                                          <button
                                            key={item.name}
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            className={`jira-branch-picker-item${
                                              isSelected ? " is-selected" : ""
                                            }`}
                                            onClick={() =>
                                              linkExternalBranchName(item.name)
                                            }
                                          >
                                            <span className="jira-branch-picker-name">
                                              <GitBranchIcon
                                                size={12}
                                                className="control-icon"
                                              />
                                              <span>{item.name}</span>
                                            </span>
                                            <span className="jira-branch-picker-meta">
                                              {item.meta}
                                            </span>
                                          </button>
                                        );
                                      })
                                    ) : (
                                      <div className="jira-branch-picker-empty">
                                        Nenhuma branch encontrada em {repo}.
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="jira-branch-picker-hint">
                                    Repositório GitHub desconectado. Informe o
                                    nome da branch manualmente.
                                  </span>
                                )}

                                <div className="external-branch-actions">
                                  {externalBranchInput.trim() && (
                                    <button
                                      type="submit"
                                      className="primary-btn quick-add-submit"
                                    >
                                      Vincular
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="secondary-btn quick-add-submit"
                                    onClick={() => {
                                      setLinkingExternalBranch(false);
                                      setExternalBranchInput("");
                                    }}
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <button
                                type="button"
                                className="link-external-branch-btn"
                                onClick={() => setLinkingExternalBranch(true)}
                              >
                                Ou vincular branch externa
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action 2: Commit */}
                  <div className="jira-dev-item">
                    <button
                      type="button"
                      className="jira-dev-action-row"
                      onClick={() => setDevCommitOpen((v) => !v)}
                    >
                      <span className="jira-dev-action-left">
                        <GitCommitIcon size={14} />
                        <span>Criar commit</span>
                      </span>
                      <ChevronDownIcon
                        size={13}
                        className={`jira-dev-chevron${devCommitOpen ? " is-open" : ""}`}
                      />
                    </button>

                    {devCommitOpen && (
                      <div className="jira-dev-subbox">
                        <span className="jira-dev-sub-label">COPIAR CHAVE</span>
                        <div className="jira-dev-copy-row">
                          <code className="jira-dev-copy-field">
                            {task.code}
                          </code>
                          <button
                            type="button"
                            className={`jira-dev-copy-square-btn${keyCopied ? " is-copied" : ""}`}
                            title={keyCopied ? "Copiado!" : "Copiar chave"}
                            onClick={async () => {
                              await copyToClipboard(task.code);
                              setKeyCopied(true);
                              window.setTimeout(() => setKeyCopied(false), 1500);
                            }}
                          >
                            {keyCopied ? (
                              <CheckIcon size={13} />
                            ) : (
                              <CopyIcon size={13} />
                            )}
                          </button>
                        </div>

                        <span className="jira-dev-sub-label">
                          COPIAR PRÉ-COMMIT
                        </span>
                        <div className="jira-dev-copy-row">
                          <code className="jira-dev-copy-field">
                            {commitMessage}
                          </code>
                          <button
                            type="button"
                            className={`jira-dev-copy-square-btn${commitCopied ? " is-copied" : ""}`}
                            title={
                              commitCopied
                                ? "Copiado!"
                                : "Copiar mensagem de commit"
                            }
                            onClick={handleCopyCommitMessage}
                          >
                            {commitCopied ? (
                              <CheckIcon size={13} />
                            ) : (
                              <CopyIcon size={13} />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action 3: Pull Request */}
                  {(task.pr || task.branch) && (
                    <div className="jira-dev-item">
                      {task.pr ? (
                        <>
                          <button
                            type="button"
                            className="jira-dev-action-row"
                            onClick={() => setDevPrOpen((v) => !v)}
                          >
                            <span className="jira-dev-action-left">
                              {task.pr.status === "merged" ? (
                                <GitMergeIcon size={14} />
                              ) : (
                                <GitPullRequestIcon size={14} />
                              )}
                              <span>
                                PR #{task.pr.number} ·{" "}
                                {task.pr.status === "merged"
                                  ? "Mergeado"
                                  : task.pr.isDraft
                                    ? "Draft"
                                    : "Aberto"}
                              </span>
                            </span>
                            <ChevronDownIcon
                              size={13}
                              className={`jira-dev-chevron${devPrOpen ? " is-open" : ""}`}
                            />
                          </button>

                          {devPrOpen && (
                            <div className="jira-dev-subpanel">
                              {task.pr.title && (
                                <span className="pr-meta-title">
                                  {task.pr.title}
                                </span>
                              )}
                              {(task.pr.reviewerId || task.pr.authorId) && (
                                <div className="pr-meta-people">
                                  {task.pr.reviewerId && (
                                    <span>
                                      Reviewer:{" "}
                                      <strong>
                                        {assignees.find(
                                          (a) => a.id === task.pr?.reviewerId,
                                        )?.name ?? task.pr.reviewerId}
                                      </strong>
                                    </span>
                                  )}
                                  {task.pr.authorId && (
                                    <span>
                                      Assinado:{" "}
                                      <strong>
                                        {assignees.find(
                                          (a) => a.id === task.pr?.authorId,
                                        )?.name ?? task.pr.authorId}
                                      </strong>
                                    </span>
                                  )}
                                </div>
                              )}
                              {task.pr.status === "open" && task.pr.isDraft && (
                                <button
                                  type="button"
                                  className="secondary-btn full-width-btn"
                                  onClick={markPrReadyForReview}
                                >
                                  <CheckIcon size={12} />
                                  Marcar pronto para review
                                </button>
                              )}
                              {task.pr.status === "open" &&
                                !task.pr.isDraft && (
                                  <button
                                    type="button"
                                    className="merge-btn full-width-btn"
                                    onClick={mergePullRequest}
                                  >
                                    <GitMergeIcon size={12} />
                                    Mergear PR #{task.pr.number}
                                  </button>
                                )}
                              {task.pr.replicatedPrs &&
                                task.pr.replicatedPrs.length > 0 && (
                                  <div className="replicated-pr-box">
                                    <span className="drawer-git-label">
                                      PRs replicados
                                    </span>
                                    {task.pr.replicatedPrs.map((rep) => (
                                      <div
                                        key={rep.number}
                                        className="replicated-pr-entry"
                                      >
                                        <span
                                          className={`git-chip ${
                                            rep.status === "merged"
                                              ? "git-chip-pr-merged"
                                              : rep.isDraft
                                                ? "git-chip-pr-draft"
                                                : "git-chip-pr-open"
                                          }`}
                                        >
                                          <span>
                                            #{rep.number} → {rep.targetBranch}
                                          </span>
                                        </span>
                                        {rep.status === "open" &&
                                          rep.isDraft && (
                                            <button
                                              type="button"
                                              className="secondary-btn credential-btn"
                                              onClick={() =>
                                                markReplicatedPrReady(
                                                  rep.number,
                                                )
                                              }
                                            >
                                              Pronto
                                            </button>
                                          )}
                                        {rep.status === "open" &&
                                          !rep.isDraft && (
                                            <button
                                              type="button"
                                              className="merge-btn credential-btn"
                                              onClick={() =>
                                                mergeReplicatedPr(rep.number)
                                              }
                                            >
                                              Mergear
                                            </button>
                                          )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                            </div>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          className="jira-dev-action-row"
                          onClick={() => setPrModalOpen(true)}
                        >
                          <span className="jira-dev-action-left">
                            <GitPullRequestIcon size={14} />
                            <span>Abrir Pull Request</span>
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="jira-dev-repo-foot">{repo}</div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {prModalOpen && task.branch && (
        <CreatePrModal
          task={task}
          branchName={task.branch}
          repo={repo}
          assignees={assignees}
          currentUser={currentUser}
          onClose={() => setPrModalOpen(false)}
          onConfirm={handleConfirmCreatePr}
        />
      )}
    </div>
  );
}
