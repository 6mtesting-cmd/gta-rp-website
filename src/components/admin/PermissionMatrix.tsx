"use client";

import { useEffect, useState, type ChangeEvent } from "react";

import { cn } from "@/lib/cn";
import {
  PERMISSION_CATEGORIES,
  PERMISSION_SCOPE_LABELS,
} from "@/lib/permission-scopes";
import {
  COURT_PERMISSION_ROLES,
  COURT_PERMISSION_ROLE_KEYS,
  formatCourtPermissionRoleDisplay,
  isCourtPermissionRoleKey,
} from "@/lib/court-permission-roles";
import { ROLE_HIERARCHY, formatRoleDisplay } from "@/lib/roles";

type Grant = { role: string; permission: string; granted: boolean };
type Defaults = Record<string, Record<string, boolean>>;
type CellSource = "saved" | "default" | "off";

function formatMatrixRole(role: string): string {
  if (isCourtPermissionRoleKey(role)) {
    return formatCourtPermissionRoleDisplay(role);
  }
  return formatRoleDisplay(role);
}

function rolesForCategory(categoryLabel: string): string[] {
  if (categoryLabel === "Court") {
    return [...ROLE_HIERARCHY, ...COURT_PERMISSION_ROLE_KEYS];
  }
  return [...ROLE_HIERARCHY];
}

function keyOf(role: string, permission: string): string {
  return `${role}:${permission}`;
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// Visual classes shared by the legend swatches and the matrix cells.
function sourceClasses(source: CellSource): string {
  if (source === "saved") return "border-violet-500 bg-violet-500 text-white";
  if (source === "default")
    return "border-violet-400/50 bg-violet-500/20 text-violet-200";
  return "border-border bg-white/[0.03] text-transparent";
}

function LegendItem({
  source,
  label,
}: {
  source: CellSource;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "inline-flex h-4 w-4 items-center justify-center rounded border",
          sourceClasses(source),
        )}
      >
        {source !== "off" ? <CheckIcon className="h-2.5 w-2.5" /> : null}
      </span>
      {label}
    </span>
  );
}

function PermCheckbox({
  checked,
  source,
  saving,
  onToggle,
  label,
}: {
  checked: boolean;
  source: CellSource;
  saving: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={saving}
      onClick={onToggle}
      className={cn(
        "inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-md border transition",
        sourceClasses(source),
        source === "off" && "hover:border-white/25",
        saving && "opacity-50",
      )}
    >
      {checked ? <CheckIcon className="h-3.5 w-3.5" /> : null}
    </button>
  );
}

export function PermissionMatrix() {
  const [saved, setSaved] = useState<Map<string, boolean>>(new Map());
  const [defaults, setDefaults] = useState<Defaults>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/admin/permissions", {
          credentials: "include",
        });
        const data = (await response.json().catch(() => ({}))) as {
          grants?: Grant[];
          defaults?: Defaults;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load permissions.");
        }
        if (cancelled) return;
        const map = new Map<string, boolean>();
        for (const grant of data.grants ?? []) {
          map.set(keyOf(grant.role, grant.permission), grant.granted);
        }
        setSaved(map);
        setDefaults(data.defaults ?? {});
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load permissions.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  function savedValue(role: string, permission: string): boolean | null {
    const key = keyOf(role, permission);
    return saved.has(key) ? saved.get(key)! : null;
  }

  function defaultValue(role: string, permission: string): boolean {
    return defaults[role]?.[permission] ?? false;
  }

  async function setGrant(role: string, permission: string, granted: boolean) {
    const key = keyOf(role, permission);
    setSavingKey(key);
    setError(null);

    // Optimistic update; rolled back on failure.
    const had = saved.has(key);
    const previous = saved.get(key);
    setSaved((current) => {
      const updated = new Map(current);
      updated.set(key, granted);
      return updated;
    });

    try {
      const response = await fetch("/api/admin/permissions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, permission, granted }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Failed to update permission.");
      }
    } catch (err) {
      setSaved((current) => {
        const updated = new Map(current);
        if (had) updated.set(key, previous!);
        else updated.delete(key);
        return updated;
      });
      setError(
        err instanceof Error ? err.message : "Failed to update permission.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  function toggle(role: string, permission: string) {
    const effective =
      savedValue(role, permission) ?? defaultValue(role, permission);
    void setGrant(role, permission, !effective);
  }

  function toggleCategory(label: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  function handleExport() {
    const grants: Grant[] = [];
    for (const [key, granted] of saved.entries()) {
      const [role, permission] = key.split(":");
      grants.push({ role, permission, granted });
    }
    const blob = new Blob([JSON.stringify({ grants }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "permissions.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    setError(null);
    try {
      const parsed = JSON.parse(await file.text()) as { grants?: Grant[] };
      for (const grant of parsed.grants ?? []) {
        if (
          typeof grant.role === "string" &&
          typeof grant.permission === "string" &&
          typeof grant.granted === "boolean"
        ) {
          await setGrant(grant.role, grant.permission, grant.granted);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to import permissions.",
      );
    } finally {
      setImporting(false);
    }
  }

  const toolbarButton =
    "inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white";

  return (
    <div className="mt-8 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <LegendItem source="saved" label="Active (saved)" />
          <LegendItem source="default" label="Default (built-in)" />
          <LegendItem source="off" label="Off" />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExport} className={toolbarButton}>
            Export
          </button>
          <label
            className={cn(toolbarButton, "cursor-pointer", importing && "opacity-60")}
          >
            {importing ? "Importing…" : "Import"}
            <input
              type="file"
              accept="application/json"
              className="hidden"
              disabled={importing}
              onChange={handleImport}
            />
          </label>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="rounded-2xl border border-border bg-surface px-4 py-8 text-center text-sm text-zinc-500">
          Loading permissions...
        </p>
      ) : (
        <div className="space-y-4">
          {PERMISSION_CATEGORIES.map((category) => {
            const isCollapsed = collapsed.has(category.label);
            return (
              <div
                key={category.label}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <button
                  type="button"
                  onClick={() => toggleCategory(category.label)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center gap-2 px-4 py-3 text-left transition hover:bg-white/[0.02]"
                >
                  <ChevronIcon
                    className={cn(
                      "h-4 w-4 text-zinc-500 transition",
                      isCollapsed && "-rotate-90",
                    )}
                  />
                  <span className="font-semibold text-white">
                    {category.label}
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-zinc-500">
                    {category.scopes.length}{" "}
                    {category.scopes.length === 1 ? "permission" : "permissions"}
                  </span>
                </button>

                {!isCollapsed ? (
                  <div className="overflow-x-auto border-t border-border">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th
                            scope="col"
                            className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-medium text-zinc-300"
                          >
                            Role
                          </th>
                          {category.scopes.map((scope) => (
                            <th
                              key={scope}
                              scope="col"
                              className="px-4 py-3 text-center text-xs font-medium text-zinc-400"
                            >
                              {PERMISSION_SCOPE_LABELS[scope]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rolesForCategory(category.label).map((role) => (
                          <tr
                            key={role}
                            className="border-b border-border last:border-b-0"
                          >
                            <th
                              scope="row"
                              className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-medium text-white"
                            >
                              <span>{formatMatrixRole(role)}</span>
                              {isCourtPermissionRoleKey(role) ? (
                                <span className="mt-0.5 block text-[11px] font-normal text-zinc-500">
                                  Discord court role
                                </span>
                              ) : null}
                            </th>
                            {category.scopes.map((scope) => {
                              const key = keyOf(role, scope);
                              const sv = savedValue(role, scope);
                              const dv = defaultValue(role, scope);
                              const effective = sv ?? dv;
                              const source: CellSource = effective
                                ? sv === true
                                  ? "saved"
                                  : "default"
                                : "off";
                              const courtRole = isCourtPermissionRoleKey(role)
                                ? COURT_PERMISSION_ROLES.find(
                                    (entry) => entry.key === role,
                                  )
                                : null;
                              const disabled = Boolean(
                                courtRole && !courtRole.scopes.includes(scope),
                              );
                              return (
                                <td key={scope} className="px-4 py-3 text-center">
                                  {disabled ? (
                                    <span
                                      className="inline-block h-5 w-5 rounded-md border border-border/40 bg-white/[0.01]"
                                      aria-hidden
                                    />
                                  ) : (
                                    <PermCheckbox
                                      checked={effective}
                                      source={source}
                                      saving={savingKey === key}
                                      onToggle={() => toggle(role, scope)}
                                      label={`${PERMISSION_SCOPE_LABELS[scope]} for ${formatMatrixRole(role)}`}
                                    />
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-zinc-600">
        Staff grants are cumulative — a more senior role inherits every
        permission held by the roles below it. Discord court roles (such as
        Federal Judge) apply only to members holding the matching Discord role.
        Webmaster always has full access. Toggling a cell saves immediately;
        cells you haven&apos;t changed use the built-in default.
      </p>
    </div>
  );
}
