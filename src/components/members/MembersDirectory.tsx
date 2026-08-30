"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { MemberCard } from "@/components/members/MemberCard";
import { cn } from "@/lib/cn";
import {
  roleColorPillStyle,
  type StaffRoleColorMap,
} from "@/lib/discord-role-colors";
import { onlineStatus } from "@/lib/online";
import {
  ROLE_HIERARCHY,
  formatRoleDisplay,
  isStaffRole,
  rolePillClasses,
  type StaffRole,
} from "@/lib/roles";
import type { MemberListItem } from "@/lib/staff-users";

type MembersDirectoryProps = {
  initialMembers: MemberListItem[];
  roleColorMap: StaffRoleColorMap;
};

const DEBOUNCE_MS = 300;

type RoleGroup = {
  key: string;
  label: string;
  members: MemberListItem[];
};

type SortMode = "role" | "recent";

const filterSelectClass =
  "rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-white outline-none transition focus:border-violet-400/50";

export function MembersDirectory({
  initialMembers,
  roleColorMap,
}: MembersDirectoryProps) {
  const [members, setMembers] = useState<MemberListItem[]>(initialMembers);
  const [query, setQuery] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [hasBioOnly, setHasBioOnly] = useState(false);
  const [roleFilter, setRoleFilter] = useState<"all" | StaffRole>("all");
  const [sortMode, setSortMode] = useState<SortMode>("role");
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    const handle = setTimeout(async () => {
      const id = ++requestId.current;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/users/search?q=${encodeURIComponent(trimmed)}`,
        );
        const data = (await res.json()) as { members?: MemberListItem[] };
        if (id === requestId.current) {
          setMembers(data.members ?? []);
        }
      } catch {
        if (id === requestId.current) setMembers([]);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(handle);
  }, [query]);

  const visibleMembers = useMemo(() => {
    let next = members;
    if (onlineOnly) {
      next = next.filter((member) => onlineStatus(member.lastActive).isOnline);
    }
    if (hasBioOnly) {
      next = next.filter((member) => member.hasBio);
    }
    if (roleFilter !== "all") {
      next = next.filter((member) =>
        roleFilter === "MEMBER"
          ? !isStaffRole(member.role) || member.role === "MEMBER"
          : member.role === roleFilter,
      );
    }
    if (sortMode === "recent") {
      next = [...next].sort((a, b) => {
        const aTime = a.lastActive ? Date.parse(a.lastActive) : 0;
        const bTime = b.lastActive ? Date.parse(b.lastActive) : 0;
        return bTime - aTime;
      });
    }
    return next;
  }, [members, onlineOnly, hasBioOnly, roleFilter, sortMode]);

  const groups = useMemo<RoleGroup[]>(() => {
    const byRole = new Map<string, MemberListItem[]>();
    for (const member of visibleMembers) {
      const key = isStaffRole(member.role) ? member.role : "MEMBER";
      const list = byRole.get(key);
      if (list) list.push(member);
      else byRole.set(key, [member]);
    }
    return ROLE_HIERARCHY.flatMap((role) => {
      const list = byRole.get(role);
      if (!list || list.length === 0) return [];
      return [{ key: role, label: formatRoleDisplay(role), members: list }];
    });
  }, [visibleMembers]);

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or @id"
            aria-label="Search citizens"
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/50 sm:max-w-xs"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-zinc-400">
              <input
                type="checkbox"
                checked={onlineOnly}
                onChange={(event) => setOnlineOnly(event.target.checked)}
                className="h-4 w-4 rounded border-border bg-surface accent-violet-500"
              />
              Online only
            </label>
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-zinc-400">
              <input
                type="checkbox"
                checked={hasBioOnly}
                onChange={(event) => setHasBioOnly(event.target.checked)}
                className="h-4 w-4 rounded border-border bg-surface accent-violet-500"
              />
              Has bio
            </label>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm text-zinc-400">
            Rank
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as "all" | StaffRole)
              }
              className={cn("ml-2", filterSelectClass)}
              aria-label="Filter by rank"
            >
              <option value="all">All ranks</option>
              {ROLE_HIERARCHY.map((role) => (
                <option key={role} value={role}>
                  {formatRoleDisplay(role)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-zinc-400">
            Sort
            <select
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
              className={cn("ml-2", filterSelectClass)}
              aria-label="Sort citizens"
            >
              <option value="role">By rank</option>
              <option value="recent">Recently active</option>
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-zinc-500">Loading citizens…</p>
        ) : visibleMembers.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {onlineOnly || hasBioOnly || roleFilter !== "all"
              ? "No citizens match these filters."
              : query.trim()
                ? "No citizens match your search."
                : "No citizens yet."}
          </p>
        ) : sortMode === "recent" ? (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleMembers.map((member) => (
              <li key={member.discordId}>
                <MemberCard member={member} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-8">
            {groups.map((group) => {
              const groupColor = roleColorMap[group.key as StaffRole] ?? null;
              const pillStyle = roleColorPillStyle(groupColor);

              return (
                <section key={group.key}>
                  <div className="mb-3 flex items-center gap-3">
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        pillStyle ? null : rolePillClasses(group.key),
                      )}
                      style={pillStyle}
                      suppressHydrationWarning
                    >
                      {group.label}
                    </span>
                    <span className="shrink-0 text-xs text-zinc-500">
                      {group.members.length}{" "}
                      {group.members.length === 1 ? "citizen" : "citizens"}
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {group.members.map((member) => (
                      <li key={member.discordId}>
                        <MemberCard member={member} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
