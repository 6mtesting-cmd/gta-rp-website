"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import {
  PERMISSION_SCOPES,
  PERMISSION_SCOPE_LABELS,
} from "@/lib/permission-scopes";
import { ROLE_HIERARCHY, formatRoleDisplay } from "@/lib/roles";

type Grant = { role: string; permission: string; granted: boolean };

function keyOf(role: string, permission: string): string {
  return `${role}:${permission}`;
}

export function PermissionMatrix() {
  const [grants, setGrants] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const roles = ROLE_HIERARCHY;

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
        setGrants(map);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load permissions.",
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

  async function toggle(role: string, permission: string, next: boolean) {
    const key = keyOf(role, permission);
    setSavingKey(key);
    setError(null);

    // Optimistic update; rolled back on failure.
    const previous = grants.get(key) ?? false;
    setGrants((current) => {
      const updated = new Map(current);
      updated.set(key, next);
      return updated;
    });

    try {
      const response = await fetch("/api/admin/permissions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, permission, granted: next }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Failed to update permission.");
      }
    } catch (err) {
      setGrants((current) => {
        const updated = new Map(current);
        updated.set(key, previous);
        return updated;
      });
      setError(
        err instanceof Error ? err.message : "Failed to update permission.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="mt-8 space-y-4">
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
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-medium text-zinc-300"
                >
                  Role
                </th>
                {PERMISSION_SCOPES.map((scope) => (
                  <th
                    key={scope}
                    scope="col"
                    className="px-4 py-3 text-center font-medium text-zinc-300"
                  >
                    {PERMISSION_SCOPE_LABELS[scope]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr
                  key={role}
                  className="border-b border-border last:border-b-0"
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-medium text-white"
                  >
                    {formatRoleDisplay(role)}
                  </th>
                  {PERMISSION_SCOPES.map((scope) => {
                    const key = keyOf(role, scope);
                    const checked = grants.get(key) ?? false;
                    const saving = savingKey === key;
                    return (
                      <td key={scope} className="px-4 py-3 text-center">
                        <label className="inline-flex items-center justify-center">
                          <span className="sr-only">
                            {PERMISSION_SCOPE_LABELS[scope]} for {formatRoleDisplay(role)}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={saving}
                            onChange={(event) =>
                              void toggle(
                                role,
                                scope,
                                event.target.checked,
                              )
                            }
                            className={cn(
                              "h-4 w-4 cursor-pointer rounded border-border bg-white/[0.04] text-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:ring-offset-0",
                              saving && "opacity-50",
                            )}
                          />
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-zinc-600">
        Grants are cumulative — a more senior role inherits every permission held
        by the roles below it. Each toggle sets that role&apos;s own grant;
        changes save immediately.
      </p>
    </div>
  );
}
