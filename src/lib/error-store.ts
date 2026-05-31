import { getSupabase } from "./supabase";
import type { ErrorCategory, ErrorSeverity } from "./error-codes";
import { fireWebhookEvent } from "./discord-webhook";

// Only the worst errors alert Discord, and at most once per cooldown window, so
// the public (unauthenticated) /api/errors/log endpoint can't flood a channel.
const ERROR_ALERT_SEVERITIES = new Set<string>(["high", "critical"]);
const ERROR_ALERT_COOLDOWN_MS = 30_000;
let lastErrorAlertAt = 0;

// Input accepted by logError. Snake_case is handled internally; callers pass
// camelCase. `details` is free-form JSON-serialisable context.
export type ErrorLogInput = {
  code: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  userMessage: string;
  adminMessage: string;
  details?: unknown;
  userId?: number | null;
  discordId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  path?: string | null;
};

// Camel-cased shape returned to the UI.
export type ErrorLog = {
  id: number;
  code: string;
  category: string;
  severity: string;
  userMessage: string;
  adminMessage: string;
  details: unknown;
  userId: number | null;
  discordId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  path: string | null;
  resolved: boolean;
  resolvedAt: string | null;
  resolvedBy: number | null;
  createdAt: string;
};

export type ErrorLogFilters = {
  category?: ErrorCategory | string;
  severity?: ErrorSeverity | string;
  resolved?: boolean;
};

type ErrorLogRow = {
  id: number;
  code: string;
  category: string;
  severity: string;
  user_message: string;
  admin_message: string;
  details: unknown;
  user_id: number | null;
  discord_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  path: string | null;
  resolved: boolean;
  resolved_at: string | null;
  resolved_by: number | null;
  created_at: string;
};

const ERROR_COLUMNS =
  "id, code, category, severity, user_message, admin_message, details, user_id, discord_id, ip_address, user_agent, path, resolved, resolved_at, resolved_by, created_at";

function rowToErrorLog(row: ErrorLogRow): ErrorLog {
  return {
    id: row.id,
    code: row.code,
    category: row.category,
    severity: row.severity,
    userMessage: row.user_message,
    adminMessage: row.admin_message,
    details: row.details,
    userId: row.user_id,
    discordId: row.discord_id,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    path: row.path,
    resolved: row.resolved,
    resolvedAt: row.resolved_at,
    resolvedBy: row.resolved_by,
    createdAt: row.created_at,
  };
}

// Record an error. This MUST NOT throw — logging failures should never break
// the calling request flow, so problems are swallowed and console-logged.
export async function logError(input: ErrorLogInput): Promise<void> {
  try {
    const supabase = getSupabase();
    const { error } = await supabase.from("error_logs").insert({
      code: input.code,
      category: input.category,
      severity: input.severity,
      user_message: input.userMessage,
      admin_message: input.adminMessage,
      details: input.details ?? null,
      user_id: input.userId ?? null,
      discord_id: input.discordId ?? null,
      ip_address: input.ipAddress ?? null,
      user_agent: input.userAgent ?? null,
      path: input.path ?? null,
    });

    if (error) {
      console.error("logError: failed to insert error log:", error);
    } else if (ERROR_ALERT_SEVERITIES.has(input.severity)) {
      const now = Date.now();
      if (now - lastErrorAlertAt > ERROR_ALERT_COOLDOWN_MS) {
        lastErrorAlertAt = now;
        // Fire-and-forget: notify subscribed Discord webhooks. Never throws.
        void fireWebhookEvent("error.logged", {
          title: `Error: ${input.code}`,
          description: input.adminMessage.slice(0, 500),
          color: input.severity === "critical" ? 0xef4444 : 0xf59e0b,
          fields: [
            { name: "Severity", value: input.severity, inline: true },
            { name: "Category", value: input.category, inline: true },
            ...(input.path
              ? [{ name: "Path", value: input.path, inline: true }]
              : []),
          ],
          footer: "Error log",
        });
      }
    }
  } catch (err) {
    console.error("logError: unexpected failure:", err);
  }
}

// Newest-first list, optionally filtered.
export async function listErrors(
  filters?: ErrorLogFilters,
  limit = 100,
): Promise<ErrorLog[]> {
  let query = getSupabase()
    .from("error_logs")
    .select(ERROR_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (filters?.category) query = query.eq("category", filters.category);
  if (filters?.severity) query = query.eq("severity", filters.severity);
  if (typeof filters?.resolved === "boolean") {
    query = query.eq("resolved", filters.resolved);
  }

  const { data, error } = await query;
  if (error) throw error;

  return ((data ?? []) as ErrorLogRow[]).map(rowToErrorLog);
}

// Mark an error resolved by the given staff user id.
export async function resolveError(
  id: number,
  resolvedBy: number,
): Promise<void> {
  const { error } = await getSupabase()
    .from("error_logs")
    .update({
      resolved: true,
      resolved_at: new Date().toISOString(),
      resolved_by: resolvedBy,
    })
    .eq("id", id);

  if (error) throw error;
}

// Severity tallies for the dashboard. Only counts unresolved errors so the
// numbers reflect outstanding work.
export async function countsBySeverity(): Promise<Record<string, number>> {
  const { data, error } = await getSupabase()
    .from("error_logs")
    .select("severity")
    .eq("resolved", false);

  if (error) throw error;

  const counts: Record<string, number> = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };

  for (const row of (data ?? []) as { severity: string }[]) {
    counts[row.severity] = (counts[row.severity] ?? 0) + 1;
  }

  return counts;
}
