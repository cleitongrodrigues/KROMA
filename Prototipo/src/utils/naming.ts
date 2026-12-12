import type { NamingConfig, Task, TaskType, TaskTypeDef } from "../types/kanban";

const DEFAULT_TYPE_BRANCH_PREFIX: Record<string, string> = {
  feature: "feat",
  bug: "fix",
  improvement: "chore",
  refactor: "refactor",
};

function resolveGitPrefix(type: TaskType, taskTypes?: TaskTypeDef[]): string {
  if (taskTypes) {
    const found = taskTypes.find((t) => t.id === type);
    if (found?.gitPrefix) {
      return found.gitPrefix.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") || "feat";
    }
  }
  return DEFAULT_TYPE_BRANCH_PREFIX[type] ?? "feat";
}

export function sanitizePrefix(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  return cleaned || "TSK";
}

export function formatTaskCode(num: number, config: NamingConfig): string {
  const prefix = sanitizePrefix(config.prefix);
  const safeNum = Math.max(1, Math.floor(num));
  const padded =
    config.numberPadding > 0
      ? String(safeNum).padStart(config.numberPadding, "0")
      : String(safeNum);
  return `${prefix}-${padded}`;
}

/**
 * Generates the next sequential task code for the active prefix.
 * If prefix changes (e.g. TSK -> CON), starts cleanly at config.startNumber (e.g. CON-001)
 * and increments CON-002, CON-003... on subsequent creations.
 */
export function getNextTaskCode(tasks: Task[], config: NamingConfig): string {
  const prefix = sanitizePrefix(config.prefix);
  const matcher = new RegExp(`^${prefix}-(\\d+)$`, "i");

  let highest = config.startNumber - 1;
  for (const task of tasks) {
    const match = task.code.match(matcher);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > highest) {
        highest = parsed;
      }
    }
  }

  return formatTaskCode(highest + 1, config);
}

export function formatBranchName(
  input: { code: string; title: string; type: TaskType },
  config: NamingConfig,
  taskTypes?: TaskTypeDef[],
): string {
  const sep = config.branchSeparator;
  const rawCode = input.code.replace(/-/g, sep);
  const formattedCode =
    config.branchCase === "upper"
      ? rawCode.toUpperCase()
      : rawCode.toLowerCase();

  let body = formattedCode;

  if (config.branchIncludeSlug) {
    const slug = input.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, sep)
      .replace(new RegExp(`^\\${sep}|\\${sep}$`, "g"), "")
      .slice(0, 26);

    if (slug) {
      const casedSlug =
        config.branchCase === "upper" ? slug.toUpperCase() : slug.toLowerCase();
      body = `${formattedCode}${sep}${casedSlug}`;
    }
  }

  if (config.branchIncludeType) {
    const typePrefix = resolveGitPrefix(input.type, taskTypes);
    const casedPrefix =
      config.branchCase === "upper"
        ? typePrefix.toUpperCase()
        : typePrefix.toLowerCase();
    return `${casedPrefix}/${body}`;
  }

  return body;
}

export function formatCommitMessage(
  input: {
    code: string;
    title: string;
    type: TaskType;
  },
  taskTypes?: TaskTypeDef[],
): string {
  const typePrefix = resolveGitPrefix(input.type, taskTypes);
  const trimmed = input.title.trim();
  const formattedTitle =
    trimmed.length > 0
      ? trimmed.charAt(0).toLowerCase() + trimmed.slice(1)
      : "atualizar demanda";
  return `${typePrefix}(${input.code}): ${formattedTitle}`;
}

export function renumberTasksWithConfig(
  tasks: Task[],
  config: NamingConfig,
  taskTypes?: TaskTypeDef[],
): Task[] {
  return tasks.map((task, idx) => {
    const nextCode = formatTaskCode(config.startNumber + idx, config);
    const nextBranch = task.branch
      ? formatBranchName(
          { code: nextCode, title: task.title, type: task.type },
          config,
          taskTypes,
        )
      : undefined;

    return {
      ...task,
      code: nextCode,
      branch: nextBranch,
    };
  });
}
