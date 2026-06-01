// Error taxonomy for the admin error log. Categories group errors by subsystem;
// severities drive the dashboard chips and triage priority.

export const ERROR_CATEGORIES = [
  "AUTH",
  "DISCORD",
  "DATABASE",
  "PERMISSION",
  "SYSTEM",
] as const;

export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export const ERROR_SEVERITIES = ["low", "medium", "high", "critical"] as const;

export type ErrorSeverity = (typeof ERROR_SEVERITIES)[number];

export function isErrorCategory(value: unknown): value is ErrorCategory {
  return (
    typeof value === "string" &&
    (ERROR_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isErrorSeverity(value: unknown): value is ErrorSeverity {
  return (
    typeof value === "string" &&
    (ERROR_SEVERITIES as readonly string[]).includes(value)
  );
}

// Known error codes, with their default category/severity. These are advisory:
// callers may log any code, but well-known ones get consistent classification.
export type KnownErrorCode = {
  code: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  description: string;
};

export const KNOWN_ERROR_CODES: Record<string, KnownErrorCode> = {
  AUTH_SESSION_INVALID: {
    code: "AUTH_SESSION_INVALID",
    category: "AUTH",
    severity: "low",
    description: "A session token failed verification or expired.",
  },
  AUTH_DISCORD_DENIED: {
    code: "AUTH_DISCORD_DENIED",
    category: "AUTH",
    severity: "low",
    description: "Discord OAuth was cancelled or denied by the user.",
  },
  DISCORD_API_ERROR: {
    code: "DISCORD_API_ERROR",
    category: "DISCORD",
    severity: "high",
    description: "A request to the Discord API failed unexpectedly.",
  },
  DISCORD_RATE_LIMITED: {
    code: "DISCORD_RATE_LIMITED",
    category: "DISCORD",
    severity: "medium",
    description: "The Discord API returned a rate-limit response.",
  },
  DB_QUERY_FAILED: {
    code: "DB_QUERY_FAILED",
    category: "DATABASE",
    severity: "high",
    description: "A Supabase query returned an error.",
  },
  DB_UNAVAILABLE: {
    code: "DB_UNAVAILABLE",
    category: "DATABASE",
    severity: "critical",
    description: "The database could not be reached.",
  },
  PERMISSION_DENIED: {
    code: "PERMISSION_DENIED",
    category: "PERMISSION",
    severity: "low",
    description: "A user attempted an action they are not authorized for.",
  },
  SYSTEM_UNHANDLED: {
    code: "SYSTEM_UNHANDLED",
    category: "SYSTEM",
    severity: "critical",
    description: "An unhandled exception bubbled up to the top level.",
  },
};
