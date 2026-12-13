export interface KromaCloudPayload {
  projects?: unknown[];
  tasksByProject?: Record<string, unknown[]>;
  columns?: unknown[];
  cycles?: unknown[];
  cyclesEnabled?: boolean;
  assignees?: unknown[];
  refinementConfig?: unknown;
  taskTypes?: unknown[];
  priorities?: unknown[];
  taskSizes?: unknown[];
  automations?: unknown[];
  githubConfig?: unknown;
  namingConfig?: unknown;
  webhookLogs?: unknown[];
  adminAuditLogs?: unknown[];
}

const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL as string | undefined
)?.replace(/\/+$/, "");
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

const TABLE = "kroma_workspace_state";
const ROW_ID = "main";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const key = SUPABASE_ANON_KEY ?? "";
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    ...extra,
  };
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export async function loadCloudWorkspaceState(): Promise<{
  payload: KromaCloudPayload;
  updatedAt: string;
} | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE}?id=eq.${ROW_ID}&select=payload,updated_at`,
      {
        method: "GET",
        headers: authHeaders(),
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      payload?: KromaCloudPayload;
      updated_at?: string;
    }>;
    const first = rows[0];
    if (!first?.payload || typeof first.payload !== "object") return null;
    return {
      payload: first.payload,
      updatedAt: first.updated_at ?? "",
    };
  } catch {
    return null;
  }
}

export async function saveCloudWorkspaceState(
  payload: KromaCloudPayload,
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
      method: "POST",
      headers: authHeaders({
        Prefer: "resolution=merge-duplicates,return=minimal",
      }),
      body: JSON.stringify({
        id: ROW_ID,
        payload,
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
