"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { MemberCard } from "@/components/members/MemberCard";
import { onlineStatus } from "@/lib/online";
import type { MemberListItem } from "@/lib/staff-users";

type MembersDirectoryProps = {
  initialMembers: MemberListItem[];
};

const DEBOUNCE_MS = 300;

export function MembersDirectory({ initialMembers }: MembersDirectoryProps) {
  const [members, setMembers] = useState<MemberListItem[]>(initialMembers);
  const [query, setQuery] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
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
        // Ignore stale responses that resolve out of order.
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

  // "Online only" is applied client-side so it composes with search results
  // without an extra round trip.
  const visibleMembers = useMemo(() => {
    if (!onlineOnly) return members;
    return members.filter((member) => onlineStatus(member.lastActive).isOnline);
  }, [members, onlineOnly]);

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or @id"
          aria-label="Search members"
          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/50 sm:max-w-xs"
        />
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-zinc-400">
          <input
            type="checkbox"
            checked={onlineOnly}
            onChange={(event) => setOnlineOnly(event.target.checked)}
            className="h-4 w-4 rounded border-border bg-surface accent-violet-500"
          />
          Online only
        </label>
      </div>

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-zinc-500">Loading members…</p>
        ) : visibleMembers.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {onlineOnly
              ? "No members are online right now."
              : query.trim()
                ? "No members match your search."
                : "No members yet."}
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleMembers.map((member) => (
              <li key={member.discordId}>
                <MemberCard member={member} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
