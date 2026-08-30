"use client";

import Image from "next/image";
import Link from "next/link";

import { AccoladeChips } from "@/components/profile/AccoladeChips";
import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
import { roleColorNameStyle } from "@/lib/discord-role-colors";
import { isRedactedDisplayName } from "@/lib/classified-display";
import type { MemberListItem } from "@/lib/staff-users";
import { isOnline } from "@/lib/online";
import {
  avatarInitialFromName,
  RedactedName,
} from "@/components/profile/RedactedName";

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
  const showRoleBorder = Boolean(member.roleColor);
  const showRoleNameColor = showRoleBorder && !member.isClassified;
  const redacted = member.isClassified || isRedactedDisplayName(member.name);
  const avatarInitial = avatarInitialFromName(member.name);

  return (
    <RoleColorCardBorder
      color={member.roleColor}
      enabled={showRoleBorder}
      radiusClass="rounded-xl"
    >
      <Link
        href={`/profile/${member.discordId}`}
        className="flex items-center gap-3 p-3 transition hover:bg-white/[0.05]"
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
            {avatarInitial}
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
        <RedactedName
          name={member.name}
          className={`truncate text-sm font-medium ${
            showRoleNameColor
              ? "role-name-shimmer bg-clip-text text-transparent"
              : redacted
                ? ""
                : "text-white"
          }`}
          style={showRoleNameColor ? roleColorNameStyle(member.roleColor) : undefined}
        />
        <p className="truncate text-xs text-zinc-500">
          {redacted
            ? "Compartment: [ CLASSIFIED ]"
            : joined
              ? `Citizen since ${joined}`
              : `@${member.discordId}`}
        </p>
        <AccoladeChips labels={member.accoladeLabels} hidden={redacted} />
      </div>
      </Link>
    </RoleColorCardBorder>
  );
}
