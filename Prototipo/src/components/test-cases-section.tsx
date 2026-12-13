import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  Assignee,
  ColumnDef,
  PriorityDef,
  Task,
  TaskActivity,
  TestCase,
  TestEvidence,
  TestExecution,
  TestStep,
  TestStepResult,
  TestStepRun,
} from "../types/kanban";
import {
  TEST_STATUS_META,
  formatFileSize,
  getDoneColumnId,
  getTestCaseStatus,
  nextTestCaseCode,
} from "../utils/testing";
import { ChevronDownIcon, ChevronRightIcon, CloseIcon } from "./icons";

export interface BugDraft {
  title: string;
  description: string;
  priority: string;
  assigneeId: string;
  caseCode: string;
  blockOrigin: boolean;
}

interface TestCasesSectionProps {
  task: Task;
  allTasks: Task[];
  columns: ColumnDef[];
  assignees: Assignee[];
  priorities: PriorityDef[];
  currentUser: Assignee;
  onUpdate: (updated: Task) => void;
  onSelectTask?: (taskId: string) => void;
  onCreateBugFromTest?: (
    origin: Task,
    draft: BugDraft,
  ) => { id: string; code: string } | null;
}

const ENVIRONMENTS = ["Homologação", "QA", "Desenvolvimento", "Produção"];
const PREVIEW_LIMIT = 350 * 1024;

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowLabel() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mo} · ${hh}:${mm}`;
}

function activity(actorId: string, action: string): TaskActivity {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return { id: uid("act"), actorId, action, createdAt: `Hoje · ${hh}:${mm}` };
}

/** Um caso sem passos cadastrados é executado como um passo único. */
function stepsOf(testCase: TestCase): TestStep[] {
  if (testCase.steps.length > 0) return testCase.steps;
  return [{ id: "main", action: testCase.title, expected: testCase.expected }];
}

function readEvidence(file: File): Promise<TestEvidence> {
  const base: TestEvidence = {
    name: file.name || "evidencia.png",
    size: file.size,
    type: file.type,
  };
  if (!file.type.startsWith("image/") || file.size > PREVIEW_LIMIT) {
    return Promise.resolve(base);
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ ...base, dataUrl: String(reader.result) });
    reader.onerror = () => resolve(base);
    reader.readAsDataURL(file);
  });
}

function Portal({ children }: { children: React.ReactNode }) {
  return createPortal(children, document.body);
}

/* ------------------------------------------------------------------ */

export function TestCasesSection({
  task,
  allTasks,
  columns,
  assignees,
  priorities,
  currentUser,
  onUpdate,
  onSelectTask,
  onCreateBugFromTest,
}: TestCasesSectionProps) {
  const [open, setOpen] = useState(true);
  const [creating, setCreating] = useState(false);
  const [runCaseId, setRunCaseId] = useState<string | null>(null);

  const doneColumnId = getDoneColumnId(columns);
  const cases = task.testCases ?? [];
  const qa = assignees.find((a) => a.id === task.qaId);
  const dev = assignees.find((a) => a.id === task.assigneeId);

  const rows = cases.map((tc) => {
    const status = getTestCaseStatus(tc, allTasks, doneColumnId);
    const last = tc.executions[tc.executions.length - 1];
    const bug = last?.bugTaskId
      ? allTasks.find((t) => t.id === last.bugTaskId)
      : undefined;
    let note = "";
    if (status === "failed" && bug) note = `Bug ${bug.code} com ${dev?.name.split(" ")[0] ?? "o Dev"}`;
    if (status === "failed" && !bug) note = "Falhou sem bug aberto";
    if (status === "fixed" && bug) note = `${bug.code} corrigido — falta retestar`;
    if (status === "impeded") {
      const reason = last?.results.find((r) => r.result === "impeded")?.reason;
      note = reason ? `Impedido: ${reason}` : "Impedido";
    }
    let action: { label: string; run: () => void } | null = null;
    if (status === "pending" || status === "impeded") action = { label: "Executar", run: () => setRunCaseId(tc.id) };
    if (status === "fixed") action = { label: "Retestar", run: () => setRunCaseId(tc.id) };
    if (status === "failed") {
      action = bug && onSelectTask
        ? { label: "Ver bug", run: () => onSelectTask(bug.id) }
        : { label: "Reexecutar", run: () => setRunCaseId(tc.id) };
    }
    return { tc, status, note, action };
  });

  const doneCount = rows.filter((r) => r.status === "done").length;
  const pct = cases.length ? Math.round((doneCount / cases.length) * 100) : 0;
  const runCase = cases.find((tc) => tc.id === runCaseId) ?? null;

  function saveCase(newCase: TestCase) {
    onUpdate({
      ...task,
      testCases: [...cases, newCase],
      activities: [
        activity(currentUser.id, `criou o caso de teste ${newCase.code}`),
        ...(task.activities ?? []),
      ],
    });
    setCreating(false);
  }

  function saveExecution(
    testCase: TestCase,
    execution: TestExecution,
    blockWithBug?: { id: string; code: string },
  ) {
    const outcomeLabel =
      execution.outcome === "pass" ? "Passou" : execution.outcome === "fail" ? "Falhou" : "Impedido";
    const entries = [
      activity(
        currentUser.id,
        `executou ${testCase.code}: ${outcomeLabel}${blockWithBug ? ` e abriu o bug ${blockWithBug.code}` : ""}`,
      ),
    ];
    onUpdate({
      ...task,
      testCases: cases.map((tc) =>
        tc.id === testCase.id ? { ...tc, executions: [...tc.executions, execution] } : tc,
      ),
      blocked: blockWithBug
        ? {
            reasonType: "dependency",
            blockingTaskId: blockWithBug.id,
            note: `Aguardando correção de ${blockWithBug.code}`,
            blockedAt: `Hoje · ${new Date().toTimeString().slice(0, 5)}`,
          }
        : task.blocked,
      activities: [...entries, ...(task.activities ?? [])],
    });
    setRunCaseId(null);
  }

  return (
    <section className="jira-section tc-section">
      <div className="tc-head">
        <button type="button" className="tc-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
          <span className="tc-title">Casos de teste</span>
        </button>
        {cases.length > 0 && (
          <span className="tc-count">
            {doneCount} de {cases.length} concluídos
          </span>
        )}
        <button type="button" className="tc-add-btn" onClick={() => setCreating(true)}>
          + Adicionar
        </button>
      </div>

      {open && (
        <>
          {cases.length > 0 && (
            <div className="tc-progress" aria-hidden="true">
              <span style={{ width: `${pct}%` }} />
            </div>
          )}

          {cases.length === 0 ? (
            <p className="tc-empty">
              Nenhum caso de teste ainda. {qa ? `${qa.name} (QA)` : "O QA"} pode escrever os casos
              antes do desenvolvimento, para o Dev saber o que será testado.
            </p>
          ) : (
            <div className="tc-list">
              {rows.map(({ tc, status, note, action }) => {
                const meta = TEST_STATUS_META[status];
                return (
                  <div key={tc.id} className="tc-row">
                    <span className="tc-code">{tc.code}</span>
                    <button type="button" className="tc-row-main" onClick={() => setRunCaseId(tc.id)}>
                      <span className="tc-row-title">{tc.title}</span>
                      {note && <span className="tc-row-note">{note}</span>}
                    </button>
                    <span className={`tc-status tc-tone-${meta.tone}`}>
                      <span className="tc-dot" />
                      {meta.label}
                    </span>
                    <span className="tc-row-action">
                      {action && (
                        <button type="button" className="secondary-btn tc-action-btn" onClick={action.run}>
                          {action.label}
                        </button>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {cases.length > 0 && (
            <div className="tc-legend">
              <span><b className="tc-tone-success">Concluído</b> = passou e tem evidência</span>
              <span><b className="tc-tone-danger">Falhou</b> = bug aberto para o Dev</span>
              <span><b className="tc-tone-warning">Corrigido</b> = Dev corrigiu, falta retestar</span>
            </div>
          )}
        </>
      )}

      {creating && (
        <NewTestCaseModal
          task={task}
          allTasks={allTasks}
          qa={qa}
          onClose={() => setCreating(false)}
          onSave={saveCase}
        />
      )}

      {runCase && (
        <TestRunModal
          task={task}
          testCase={runCase}
          allTasks={allTasks}
          assignees={assignees}
          priorities={priorities}
          currentUser={currentUser}
          canCreateBug={Boolean(onCreateBugFromTest)}
          onClose={() => setRunCaseId(null)}
          onFinish={(execution) => saveExecution(runCase, execution)}
          onCreateBug={(execution, draft) => {
            const created = onCreateBugFromTest?.(task, draft) ?? null;
            if (!created) return;
            saveExecution(
              runCase,
              { ...execution, bugTaskId: created.id },
              draft.blockOrigin ? created : undefined,
            );
          }}
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function useEscape(onClose: () => void) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [onClose]);
}

function NewTestCaseModal({
  task,
  allTasks,
  qa,
  onClose,
  onSave,
}: {
  task: Task;
  allTasks: Task[];
  qa?: Assignee;
  onClose: () => void;
  onSave: (tc: TestCase) => void;
}) {
  useEscape(onClose);
  const [title, setTitle] = useState("");
  const [expected, setExpected] = useState("");
  const [precondition, setPrecondition] = useState("");
  const [steps, setSteps] = useState<TestStep[]>([]);

  const reusable = useMemo(
    () =>
      allTasks
        .filter((t) => t.id !== task.id)
        .flatMap((t) => (t.testCases ?? []).map((tc) => ({ task: t, tc }))),
    [allTasks, task.id],
  );

  const valid = title.trim().length > 0 && expected.trim().length > 0;

  function copyFrom(key: string) {
    const found = reusable.find((r) => r.tc.id === key);
    if (!found) return;
    setTitle(found.tc.title);
    setExpected(found.tc.expected);
    setPrecondition(found.tc.precondition ?? "");
    setSteps(found.tc.steps.map((s) => ({ ...s, id: uid("step") })));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    onSave({
      id: uid("tc"),
      code: nextTestCaseCode(task),
      title: title.trim(),
      expected: expected.trim(),
      precondition: precondition.trim() || undefined,
      steps: steps
        .filter((s) => s.action.trim())
        .map((s) => ({ ...s, action: s.action.trim(), expected: s.expected.trim() || "—" })),
      executions: [],
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <Portal>
      <div className="overlay-backdrop overlay-center tc-overlay" onClick={onClose}>
        <form
          className="modal-card tc-modal"
          onClick={(e) => e.stopPropagation()}
          onSubmit={submit}
          role="dialog"
          aria-modal="true"
          aria-label="Novo caso de teste"
        >
          <div className="modal-header">
            <div>
              <div className="tc-modal-kicker">
                Novo caso de teste em <span className="tc-mono">{task.code}</span>
              </div>
              <h2>Novo caso de teste</h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
              <CloseIcon size={16} />
            </button>
          </div>

          <div className="modal-form tc-form">
            <label className="drawer-field">
              <span>O que será testado *</span>
              <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: token expirado retorna 401" />
            </label>
            <label className="drawer-field">
              <span>Resultado esperado *</span>
              <textarea className="drawer-textarea" rows={2} value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="Ex.: a API responde 401 Unauthorized" />
            </label>
            <label className="drawer-field">
              <span>Pré-condição (opcional)</span>
              <input value={precondition} onChange={(e) => setPrecondition(e.target.value)} placeholder="Ex.: usuário com 2FA ativo" />
            </label>

            <div className="drawer-field">
              <span>Passos (opcional — para testes simples, título e resultado esperado bastam)</span>
              {steps.map((step, i) => (
                <div key={step.id} className="tc-step-edit">
                  <span className="tc-step-num">{i + 1}</span>
                  <input
                    aria-label={`Ação do passo ${i + 1}`}
                    value={step.action}
                    placeholder="Ação"
                    onChange={(e) => setSteps((cur) => cur.map((s) => (s.id === step.id ? { ...s, action: e.target.value } : s)))}
                  />
                  <input
                    aria-label={`Esperado do passo ${i + 1}`}
                    value={step.expected}
                    placeholder="Esperado neste passo"
                    onChange={(e) => setSteps((cur) => cur.map((s) => (s.id === step.id ? { ...s, expected: e.target.value } : s)))}
                  />
                  <button type="button" className="icon-btn" aria-label={`Remover passo ${i + 1}`} onClick={() => setSteps((cur) => cur.filter((s) => s.id !== step.id))}>
                    <CloseIcon size={14} />
                  </button>
                </div>
              ))}
              <button type="button" className="tc-link-btn" onClick={() => setSteps((cur) => [...cur, { id: uid("step"), action: "", expected: "" }])}>
                + Adicionar passo
              </button>
            </div>

            <div className="drawer-meta-grid">
              <div className="drawer-field">
                <span>QA responsável</span>
                <div className="tc-static">{qa?.name ?? "Defina o QA na demanda"}</div>
              </div>
              <label className="drawer-field">
                <span>Reaproveitar</span>
                <select value="" onChange={(e) => copyFrom(e.target.value)} disabled={reusable.length === 0}>
                  <option value="">{reusable.length ? "Copiar caso de outra demanda…" : "Nenhum caso em outras demandas"}</option>
                  {reusable.map(({ task: t, tc }) => (
                    <option key={tc.id} value={tc.id}>
                      {t.code} · {tc.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="modal-footer tc-footer">
              <span className="tc-footer-hint">
                {valid ? "Vai aparecer como Pendente na demanda." : "Preencha o que será testado e o resultado esperado."}
              </span>
              <button type="button" className="secondary-btn" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="primary-btn" disabled={!valid}>
                Salvar caso de teste
              </button>
            </div>
          </div>
        </form>
      </div>
    </Portal>
  );
}

/* ------------------------------------------------------------------ */

type RunState = Record<string, { result?: TestStepResult; obtained: string; evidence?: TestEvidence; reason: string }>;

const RESULT_OPTIONS: { value: TestStepResult; label: string }[] = [
  { value: "pass", label: "Passou" },
  { value: "fail", label: "Falhou" },
  { value: "impeded", label: "Impedido" },
  { value: "na", label: "N/A" },
];

function TestRunModal({
  task,
  testCase,
  allTasks,
  assignees,
  priorities,
  currentUser,
  canCreateBug,
  onClose,
  onFinish,
  onCreateBug,
}: {
  task: Task;
  testCase: TestCase;
  allTasks: Task[];
  assignees: Assignee[];
  priorities: PriorityDef[];
  currentUser: Assignee;
  canCreateBug: boolean;
  onClose: () => void;
  onFinish: (execution: TestExecution) => void;
  onCreateBug: (execution: TestExecution, draft: BugDraft) => void;
}) {
  const [bugOpen, setBugOpen] = useState(false);
  useEscape(() => (bugOpen ? setBugOpen(false) : onClose()));
  const steps = stepsOf(testCase);
  const [environment, setEnvironment] = useState(ENVIRONMENTS[0]);
  const [version, setVersion] = useState(
    task.pr ? `PR #${task.pr.number}` : (task.branch ?? ""),
  );
  const [run, setRun] = useState<RunState>(() =>
    Object.fromEntries(steps.map((s) => [s.id, { obtained: "", reason: "" }])),
  );
  const activeStep = useRef<string | null>(null);

  function patch(stepId: string, p: Partial<RunState[string]>) {
    setRun((cur) => ({ ...cur, [stepId]: { ...cur[stepId], ...p } }));
  }

  async function attach(stepId: string, file: File | undefined | null) {
    if (!file) return;
    const evidence = await readEvidence(file);
    patch(stepId, { evidence });
  }

  function handlePaste(e: React.ClipboardEvent) {
    const stepId = activeStep.current;
    if (!stepId) return;
    const file = Array.from(e.clipboardData.files)[0];
    if (file) {
      e.preventDefault();
      void attach(stepId, file);
    }
  }

  const missing: string[] = [];
  const noResult = steps.filter((s) => !run[s.id].result).length;
  if (noResult) missing.push(`resultado em ${noResult} passo(s)`);
  const noEvidence = steps
    .map((s, i) => ((run[s.id].result === "pass" || run[s.id].result === "fail") && !run[s.id].evidence ? i + 1 : 0))
    .filter(Boolean);
  if (noEvidence.length) missing.push(`evidência no passo ${noEvidence.join(", ")}`);
  const noObtained = steps
    .map((s, i) => (run[s.id].result === "fail" && !run[s.id].obtained.trim() ? i + 1 : 0))
    .filter(Boolean);
  if (noObtained.length) missing.push(`resultado obtido no passo ${noObtained.join(", ")}`);
  const noReason = steps
    .map((s, i) => (run[s.id].result === "impeded" && !run[s.id].reason.trim() ? i + 1 : 0))
    .filter(Boolean);
  if (noReason.length) missing.push(`motivo do impedimento no passo ${noReason.join(", ")}`);

  const results = steps.map((s) => run[s.id].result);
  const outcome: TestExecution["outcome"] = results.includes("fail")
    ? "fail"
    : results.includes("impeded")
      ? "impeded"
      : "pass";
  const complete = missing.length === 0;
  const firstFail = steps.findIndex((s) => run[s.id].result === "fail");

  function buildExecution(): TestExecution {
    return {
      id: uid("exec"),
      number: testCase.executions.length + 1,
      executedAt: nowLabel(),
      executedById: currentUser.id,
      environment,
      version: version.trim() || undefined,
      outcome,
      results: steps.map((s): TestStepRun => {
        const r = run[s.id];
        return {
          stepId: s.id,
          result: r.result ?? "na",
          obtained: r.obtained.trim() || undefined,
          evidence: r.evidence,
          reason: r.reason.trim() || undefined,
        };
      }),
    };
  }

  const overall = !results.some(Boolean)
    ? { label: "Não executado", tone: "neutral" }
    : outcome === "fail"
      ? { label: "Falhou", tone: "danger" }
      : outcome === "impeded"
        ? { label: "Impedido", tone: "warning" }
        : results.every(Boolean)
          ? { label: "Passou", tone: "success" }
          : { label: "Em execução", tone: "warning" };

  const executorName = (id: string) => assignees.find((a) => a.id === id)?.name ?? "—";

  return (
    <Portal>
      <div className="overlay-backdrop overlay-center tc-overlay" onClick={onClose}>
        <div
          className="modal-card tc-modal tc-run-modal"
          onClick={(e) => e.stopPropagation()}
          onPaste={handlePaste}
          role="dialog"
          aria-modal="true"
          aria-label={`Executar ${testCase.code}`}
        >
          <div className="modal-header">
            <div>
              <div className="tc-modal-kicker">
                Executando caso de teste · <span className="tc-mono">{task.code}</span> /{" "}
                <span className="tc-mono">{testCase.code}</span>
              </div>
              <h2>{testCase.title}</h2>
            </div>
            <span className={`tc-status tc-tone-${overall.tone}`}>
              <span className="tc-dot" />
              {overall.label}
            </span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
              <CloseIcon size={16} />
            </button>
          </div>

          <div className="tc-run-meta">
            <label className="drawer-field">
              <span>Ambiente</span>
              <select value={environment} onChange={(e) => setEnvironment(e.target.value)}>
                {ENVIRONMENTS.map((env) => (
                  <option key={env}>{env}</option>
                ))}
              </select>
            </label>
            <label className="drawer-field">
              <span>Versão testada</span>
              <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="PR, branch ou commit" />
            </label>
            <div className="drawer-field">
              <span>Executado por</span>
              <div className="tc-static">{currentUser.name}</div>
            </div>
            <div className="drawer-field">
              <span>Pré-condição</span>
              <div className="tc-static">{testCase.precondition ?? "—"}</div>
            </div>
          </div>

          <div className="tc-run-body">
            <div className="tc-run-grid tc-run-headrow">
              <span>#</span>
              <span>Ação</span>
              <span>Resultado esperado</span>
              <span>Resultado</span>
            </div>
            {steps.map((step, i) => {
              const r = run[step.id];
              const needsEvidence = r.result === "pass" || r.result === "fail";
              return (
                <div key={step.id} className={`tc-run-step${r.result === "fail" ? " is-fail" : ""}`}>
                  <div className="tc-run-grid">
                    <span className="tc-step-num">{i + 1}</span>
                    <span>{step.action}</span>
                    <span className="tc-muted">{step.expected}</span>
                    <span className="tc-result-group" role="group" aria-label={`Resultado do passo ${i + 1}`}>
                      {RESULT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={r.result === opt.value}
                          className={`tc-result-btn tc-result-${opt.value}${r.result === opt.value ? " is-on" : ""}`}
                          onClick={() => {
                            activeStep.current = step.id;
                            patch(step.id, { result: r.result === opt.value ? undefined : opt.value });
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </span>
                  </div>

                  {needsEvidence && (
                    <div className={`tc-run-extra${r.result === "fail" ? " is-split" : ""}`}>
                      {r.result === "fail" && (
                        <label className="drawer-field">
                          <span>Resultado obtido</span>
                          <textarea
                            className="drawer-textarea"
                            rows={2}
                            value={r.obtained}
                            placeholder="O que aconteceu de fato?"
                            onChange={(e) => patch(step.id, { obtained: e.target.value })}
                          />
                        </label>
                      )}
                      <div className="drawer-field">
                        <span>Evidência</span>
                        <label
                          className={`tc-evidence${r.evidence ? " has-file" : ""}`}
                          tabIndex={0}
                          onFocus={() => (activeStep.current = step.id)}
                          onMouseEnter={() => (activeStep.current = step.id)}
                        >
                          {r.evidence?.dataUrl ? (
                            <img src={r.evidence.dataUrl} alt="" className="tc-evidence-thumb" />
                          ) : (
                            <span className="tc-evidence-ext">
                              {r.evidence ? (r.evidence.name.split(".").pop() ?? "").slice(0, 4).toUpperCase() : "IMG"}
                            </span>
                          )}
                          <span className="tc-evidence-text">
                            <b>{r.evidence ? r.evidence.name : "Evidência obrigatória"}</b>
                            <span>
                              {r.evidence
                                ? `${formatFileSize(r.evidence.size)} · clique para trocar`
                                : "Cole o print (Ctrl+V), arraste um vídeo ou log, ou escolha o arquivo"}
                            </span>
                          </span>
                          <input
                            type="file"
                            className="tc-hidden-file"
                            onChange={(e) => {
                              void attach(step.id, e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {r.result === "impeded" && (
                    <label className="drawer-field tc-run-reason">
                      <span>Motivo do impedimento</span>
                      <input value={r.reason} placeholder="Ex.: homologação fora do ar" onChange={(e) => patch(step.id, { reason: e.target.value })} />
                    </label>
                  )}
                </div>
              );
            })}

            {testCase.executions.length > 0 && (
              <div className="tc-history">
                <span className="tc-history-title">Histórico de execuções</span>
                {[...testCase.executions].reverse().map((ex) => {
                  const bug = ex.bugTaskId ? allTasks.find((t) => t.id === ex.bugTaskId) : undefined;
                  const label = ex.outcome === "pass" ? "Passou" : ex.outcome === "fail" ? "Falhou" : "Impedido";
                  const tone = ex.outcome === "pass" ? "success" : ex.outcome === "fail" ? "danger" : "warning";
                  return (
                    <div key={ex.id} className="tc-history-row">
                      <span>#{ex.number} · {ex.executedAt}</span>
                      <span>{executorName(ex.executedById)}</span>
                      <span className={`tc-tone-${tone}`}>{label}</span>
                      <span className="tc-muted">{ex.environment}{ex.version ? ` · ${ex.version}` : ""}</span>
                      {bug && <span className="tc-mono">bug {bug.code}</span>}
                      <span className="tc-muted">
                        {ex.results.filter((r) => r.evidence).length} evidência(s)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="modal-footer tc-footer">
            <span className="tc-footer-hint">
              {complete ? "Tudo certo para finalizar." : `Falta: ${missing.join(" · ")}`}
            </span>
            {canCreateBug && (
              <button
                type="button"
                className="secondary-btn tc-bug-btn"
                disabled={!complete || outcome !== "fail"}
                title={outcome !== "fail" ? "Disponível quando algum passo falhar" : undefined}
                onClick={() => setBugOpen(true)}
              >
                Criar bug da falha
              </button>
            )}
            <button type="button" className="primary-btn" disabled={!complete} onClick={() => onFinish(buildExecution())}>
              Finalizar execução
            </button>
          </div>
        </div>

        {bugOpen && firstFail >= 0 && (
          <BugFromTestModal
            task={task}
            testCase={testCase}
            steps={steps}
            run={run}
            failedIndex={firstFail}
            environment={environment}
            version={version}
            assignees={assignees}
            priorities={priorities}
            onClose={() => setBugOpen(false)}
            onConfirm={(draft) => onCreateBug(buildExecution(), draft)}
          />
        )}
      </div>
    </Portal>
  );
}

/* ------------------------------------------------------------------ */

function BugFromTestModal({
  task,
  testCase,
  steps,
  run,
  failedIndex,
  environment,
  version,
  assignees,
  priorities,
  onClose,
  onConfirm,
}: {
  task: Task;
  testCase: TestCase;
  steps: TestStep[];
  run: RunState;
  failedIndex: number;
  environment: string;
  version: string;
  assignees: Assignee[];
  priorities: PriorityDef[];
  onClose: () => void;
  onConfirm: (draft: BugDraft) => void;
}) {
  const failed = steps[failedIndex];
  const failedRun = run[failed.id];
  const evidences = steps.map((s) => run[s.id].evidence).filter(Boolean) as TestEvidence[];
  const [title, setTitle] = useState(`Falha: ${testCase.title}`);
  const [description, setDescription] = useState(() =>
    [
      `Encontrado em ${task.code} · ${testCase.code} — ${testCase.title}`,
      "",
      "Passos para reproduzir:",
      ...steps.slice(0, failedIndex + 1).map((s, i) => `${i + 1}. ${s.action}`),
      "",
      `Esperado: ${failed.expected}`,
      `Obtido: ${failedRun.obtained.trim()}`,
      `Ambiente: ${environment}${version.trim() ? ` · Versão: ${version.trim()}` : ""}`,
      evidences.length ? `Evidência: ${evidences.map((e) => e.name).join(", ")}` : "",
    ]
      .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
      .join("\n"),
  );
  const highest = [...priorities].sort((a, b) => b.level - a.level)[1]?.id ?? task.priority;
  const [priority, setPriority] = useState(highest);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId);
  const [blockOrigin, setBlockOrigin] = useState(true);
  const evidenceThumb = failedRun.evidence;

  return (
    <div className="overlay-backdrop overlay-center tc-overlay tc-overlay-top" onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="modal-card tc-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Novo bug a partir da falha">
        <div className="modal-header">
          <div>
            <div className="tc-modal-kicker">
              <span className="tc-bug-tag">BUG</span> a partir de <span className="tc-mono">{testCase.code}</span>
            </div>
            <h2>Novo bug a partir da falha</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="modal-form tc-form">
          <p className="tc-note">Preenchido com os dados da execução. Revise e crie: o bug vai para o Dev com o que foi testado, esperado, obtido e evidência.</p>
          <label className="drawer-field">
            <span>Título</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="drawer-field">
            <span>Descrição gerada</span>
            <textarea className="drawer-textarea tc-bug-desc" rows={9} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          {evidenceThumb && (
            <div className="tc-evidence has-file tc-evidence-static">
              {evidenceThumb.dataUrl ? (
                <img src={evidenceThumb.dataUrl} alt="" className="tc-evidence-thumb" />
              ) : (
                <span className="tc-evidence-ext">{(evidenceThumb.name.split(".").pop() ?? "").slice(0, 4).toUpperCase()}</span>
              )}
              <span className="tc-evidence-text">
                <b>{evidenceThumb.name}</b>
                <span>evidência da falha · fica registrada na execução</span>
              </span>
            </div>
          )}
          <div className="drawer-meta-grid">
            <label className="drawer-field">
              <span>Prioridade</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {priorities.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </label>
            <label className="drawer-field">
              <span>Dev</span>
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                {assignees.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="tc-check">
            <input type="checkbox" checked={blockOrigin} onChange={(e) => setBlockOrigin(e.target.checked)} />
            Bloquear {task.code} até este bug ser resolvido
          </label>
          <div className="modal-footer tc-footer">
            <span className="tc-footer-hint" />
            <button type="button" className="secondary-btn" onClick={onClose}>Voltar</button>
            <button
              type="button"
              className="primary-btn"
              disabled={!title.trim()}
              onClick={() =>
                onConfirm({ title: title.trim(), description, priority, assigneeId, caseCode: testCase.code, blockOrigin })
              }
            >
              Criar bug
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

