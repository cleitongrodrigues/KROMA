import type {
  ColumnDef,
  PriorityDef,
  TaskSizeDef,
  TaskTypeDef,
} from "../types/kanban";

export interface ParsedMarkdownTask {
  id: string;
  selected: boolean;
  title: string;
  description: string;
  type: string;
  priority: string;
  size?: string;
  subtasks: { title: string; done: boolean }[];
  sourceLabel?: string;
}

interface ParseOptions {
  taskTypes: TaskTypeDef[];
  priorities: PriorityDef[];
  taskSizes: TaskSizeDef[];
  columns: ColumnDef[];
}

function normalizeStr(val: string): string {
  return val
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function matchType(raw: string | undefined, taskTypes: TaskTypeDef[]): string {
  const fallback = taskTypes[0]?.id ?? "feature";
  if (!raw) return fallback;
  const n = normalizeStr(raw);
  const direct = taskTypes.find(
    (t) => normalizeStr(t.id) === n || normalizeStr(t.label) === n,
  );
  if (direct) return direct.id;

  if (n.includes("bug") || n.includes("fix") || n.includes("erro")) {
    return (
      taskTypes.find((t) => normalizeStr(t.id).includes("bug"))?.id ?? fallback
    );
  }
  if (n.includes("refact") || n.includes("melhoria")) {
    return (
      taskTypes.find((t) => normalizeStr(t.id).includes("refactor"))?.id ??
      fallback
    );
  }
  if (n.includes("doc")) {
    return (
      taskTypes.find((t) => normalizeStr(t.id).includes("doc"))?.id ?? fallback
    );
  }
  return fallback;
}

function matchPriority(
  raw: string | undefined,
  priorities: PriorityDef[],
): string {
  const fallback =
    priorities.find((p) => normalizeStr(p.id) === "medium")?.id ??
    priorities[0]?.id ??
    "medium";
  if (!raw) return fallback;
  const n = normalizeStr(raw);
  const direct = priorities.find(
    (p) => normalizeStr(p.id) === n || normalizeStr(p.label) === n,
  );
  if (direct) return direct.id;

  if (n.includes("crit") || n.includes("urgent") || n.includes("blocker")) {
    return (
      priorities.find((p) => normalizeStr(p.id).includes("crit"))?.id ??
      fallback
    );
  }
  if (n.includes("alta") || n.includes("high")) {
    return (
      priorities.find((p) => normalizeStr(p.id).includes("high"))?.id ??
      fallback
    );
  }
  if (n.includes("baixa") || n.includes("low")) {
    return (
      priorities.find((p) => normalizeStr(p.id).includes("low"))?.id ?? fallback
    );
  }
  return fallback;
}

function matchSize(
  raw: string | undefined,
  taskSizes: TaskSizeDef[],
): string | undefined {
  if (!raw) return undefined;
  const n = normalizeStr(raw);
  const found = taskSizes.find(
    (s) => normalizeStr(s.id) === n || normalizeStr(s.label) === n,
  );
  return found?.id;
}

function cleanTaskTitle(rawHeading: string): string {
  return rawHeading
    .replace(/^(?:tarefa|task|demanda|item)\s*\d+\s*[-–—:]\s*/i, "")
    .replace(/^\d+[.)]\s+/, "")
    .replace(/^\[[A-Z]+-\d+\]\s*/i, "")
    .replace(/\*\*/g, "")
    .trim();
}

export function parseMarkdownTasks(
  markdown: string,
  options: ParseOptions,
): ParsedMarkdownTask[] {
  const text = markdown.replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  const lines = text.split("\n");
  const results: ParsedMarkdownTask[] = [];

  // Check if markdown uses ### or ## headings for tasks
  const headingMatches = lines.filter((l) => /^#{2,3}\s+/.test(l.trim()));
  const hasH3Tasks = lines.some((l) => /^###\s+/.test(l.trim()));
  const taskHeadingRegex = hasH3Tasks ? /^###\s+(.+)$/ : /^##\s+(.+)$/;

  if (headingMatches.length > 0) {
    let currentPhase = "";
    let currentTitle = "";
    let currentLines: string[] = [];
    let inCodeFence = false;

    const flushBlock = () => {
      if (!currentTitle) return;
      const body = currentLines.join("\n").trim();

      // Skip non-task overview sections when they only contain diagrams/intros
      const lowerTitle = normalizeStr(currentTitle);
      if (
        (lowerTitle.includes("arquitetura") ||
          lowerTitle.includes("visao geral") ||
          lowerTitle.includes("sumario") ||
          lowerTitle.includes("indice")) &&
        !body.includes("**Objetivo") &&
        !body.includes("**Descricao") &&
        !body.includes("- [")
      ) {
        return;
      }

      let typeRaw: string | undefined;
      let priorityRaw: string | undefined;
      let sizeRaw: string | undefined;
      const descParts: string[] = [];
      const subtasks: { title: string; done: boolean }[] = [];
      let inSubtasksSection = false;

      for (const rawLine of currentLines) {
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed === "---") continue;

        const metaMatch = trimmed.match(
          /^[-*]?\s*\*\*([^:*]+):?\*\*:?\s*(.*)$/,
        );
        if (metaMatch) {
          const key = normalizeStr(metaMatch[1]);
          const val = metaMatch[2].trim();
          inSubtasksSection = false;

          if (key === "tipo" || key === "type") {
            typeRaw = val;
            continue;
          }
          if (key === "prioridade" || key === "priority") {
            priorityRaw = val;
            continue;
          }
          if (
            key === "estimativa" ||
            key === "tamanho" ||
            key === "size" ||
            key === "pontos"
          ) {
            sizeRaw = val;
            continue;
          }
          if (
            key === "o que fazer" ||
            key === "subtarefas" ||
            key === "checklist" ||
            key === "entregaveis" ||
            key === "passos"
          ) {
            inSubtasksSection = true;
            if (val) subtasks.push({ title: val, done: false });
            continue;
          }
          if (key === "camada" || key === "modulo" || key === "categoria") {
            if (val) descParts.push(`Camada: ${val}`);
            continue;
          }
          if (key === "objetivo" || key === "descricao" || key === "resumo") {
            if (val) descParts.push(val);
            continue;
          }
          if (
            key.includes("criterio") ||
            key.includes("aceite") ||
            key.includes("observa")
          ) {
            if (val) descParts.push(`Critério de aceite: ${val}`);
            continue;
          }
          if (val) {
            descParts.push(`${metaMatch[1].trim()}: ${val}`);
          }
          continue;
        }

        // Checklist item (- [ ] or - [x])
        const checkMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.+)$/);
        if (checkMatch) {
          subtasks.push({
            title: checkMatch[2].replace(/`/g, "").trim(),
            done: checkMatch[1].toLowerCase() === "x",
          });
          continue;
        }

        // Bullet inside "O que fazer" / "Subtarefas"
        const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
        if (bulletMatch && inSubtasksSection) {
          subtasks.push({
            title: bulletMatch[1].replace(/;$/, "").trim(),
            done: false,
          });
          continue;
        }

        if (!trimmed.startsWith("```")) {
          descParts.push(trimmed);
        }
      }

      const cleanedTitle = cleanTaskTitle(currentTitle);
      if (!cleanedTitle) return;

      results.push({
        id: `md-${results.length + 1}-${Date.now()}`,
        selected: true,
        title: cleanedTitle,
        description: descParts.join("\n\n").trim(),
        type: matchType(typeRaw || currentTitle, options.taskTypes),
        priority: matchPriority(priorityRaw, options.priorities),
        size: matchSize(sizeRaw, options.taskSizes),
        subtasks,
        sourceLabel: currentPhase || undefined,
      });
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("```")) {
        inCodeFence = !inCodeFence;
        if (currentTitle) currentLines.push(line);
        continue;
      }
      if (inCodeFence) {
        if (currentTitle) currentLines.push(line);
        continue;
      }

      if (hasH3Tasks && /^##\s+(.+)$/.test(trimmed)) {
        flushBlock();
        currentTitle = "";
        currentLines = [];
        currentPhase = trimmed.replace(/^##\s+/, "").trim();
        continue;
      }

      const taskMatch = trimmed.match(taskHeadingRegex);
      if (taskMatch) {
        flushBlock();
        currentTitle = taskMatch[1].trim();
        currentLines = [];
        continue;
      }

      if (currentTitle) {
        currentLines.push(line);
      }
    }
    flushBlock();
  }

  // Fallback: flat bullet / checkbox list (- [ ] Task or - Task)
  if (results.length === 0) {
    let currentTask: ParsedMarkdownTask | null = null;
    for (const line of lines) {
      const topCheck = line.match(/^[-*]\s+\[([ xX])\]\s+(.+)$/);
      const topBullet = line.match(/^[-*]\s+(.+)$/);
      const subCheck = line.match(/^\s{2,}[-*]\s+(?:\[([ xX])\]\s+)?(.+)$/);

      if (subCheck && currentTask) {
        currentTask.subtasks.push({
          title: subCheck[2].trim(),
          done: (subCheck[1] ?? "").toLowerCase() === "x",
        });
        continue;
      }

      if (topCheck || topBullet) {
        if (currentTask) results.push(currentTask);
        const rawTitle = (topCheck ? topCheck[2] : topBullet![1]).trim();
        currentTask = {
          id: `md-${results.length + 1}-${Date.now()}`,
          selected: true,
          title: cleanTaskTitle(rawTitle),
          description: "",
          type: matchType(rawTitle, options.taskTypes),
          priority: matchPriority(undefined, options.priorities),
          subtasks: [],
        };
      }
    }
    if (currentTask) results.push(currentTask);
  }

  return results;
}
