const MONTHS_PT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const DEFAULT_YEAR = 2026;

/**
 * Converts either an ISO string ("2026-12-15") or a Portuguese short label
 * ("15 de dez") into an ISO YYYY-MM-DD string suitable for <input type="date">.
 */
export function parseDueDateToIso(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const ptMatch = trimmed
    .toLowerCase()
    .match(/^(\d{1,2})\s+de\s+([a-zç]{3})/);
  if (ptMatch) {
    const day = Number.parseInt(ptMatch[1], 10);
    const monthIndex = MONTHS_PT.indexOf(ptMatch[2]);
    if (monthIndex !== -1 && day >= 1 && day <= 31) {
      const mm = String(monthIndex + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      return `${DEFAULT_YEAR}-${mm}-${dd}`;
    }
  }

  return "";
}

/**
 * Formats an ISO string ("2026-12-15") into compact Portuguese ("15 de dez").
 * If the input is already a short label, returns it unchanged.
 */
export function formatDueDateLabel(value?: string): string {
  if (!value) return "Sem data";
  const trimmed = value.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!isoMatch) return trimmed;

  const monthIdx = Number.parseInt(isoMatch[2], 10) - 1;
  const day = isoMatch[3];
  const monthName = MONTHS_PT[monthIdx];
  if (!monthName) return trimmed;

  return `${day} de ${monthName}`;
}

/**
 * Returns a sortable timestamp for chronological ordering (empty dates go last).
 */
export function getDueDateSortValue(value?: string): number {
  const iso = parseDueDateToIso(value);
  if (!iso) return Number.MAX_SAFE_INTEGER;
  const parsed = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}
