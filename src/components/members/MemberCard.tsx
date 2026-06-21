"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { roleColorNameStyle } from "@/lib/discord-role-colors";
import type { MemberListItem } from "@/lib/staff-users";
import { isOnline } from "@/lib/online";

type MemberCardProps = {
  member: MemberListItem;
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

// Fixed locale + UTC so the server and client render the same string (no
// hydration mismatch).
function formatJoinDate(iso: string | null): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function MemberCard({ member }: MemberCardProps) {
  const online = isOnline(member.lastActive);
  const joined = formatJoinDate(member.serverJoinDate);
  const hasRoleColor = Boolean(member.roleColor);

  return (
    <Link
      href={`/profile/${member.discordId}`}
      className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition hover:border-white/20 hover:bg-white/[0.05]"
      style={
        member.roleColor
          ? ({
              borderColor: `color-mix(in srgb, ${member.roleColor} 22%, transparent)`,
            } as CSSProperties)
          : undefined
      }
      suppressHydrationWarning
    >
      <span className="relative shrink-0">
        {isDiscordCdn(member.image) ? (
          <Image
            src={member.image}
            alt={member.name}
            width={40}
            height={40}
            className="h-10 w-10 rounded-full border border-white/10 object-cover"
          />
        ) : member.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.image}
            alt={member.name}
            width={40}
            height={40}
            className="h-10 w-10 rounded-full border border-white/10 object-cover"
          />
        ) : (
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-semibold text-zinc-300"
            aria-hidden
          >
            {member.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        {online ? (
          <span
            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-green-500"
            aria-label="Online"
            title="Online now"
          />
        ) : null}
      </span>

      <div className="min-w-0">
        <p
          className={`truncate text-sm font-medium ${
            hasRoleColor
              ? "role-name-shimmer bg-clip-text text-transparent"
              : "text-white"
          }`}
          style={roleColorNameStyle(member.roleColor)}
          suppressHydrationWarning
        >
          {member.name}
        </p>
        <p className="truncate text-xs text-zinc-500">
          {joined ? `Member since ${joined}` : `@${member.discordId}`}
        </p>
      </div>
    </Link>
  );
}
