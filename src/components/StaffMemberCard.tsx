"use client";

import Image from "next/image";

import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
import {
  avatarInitialFromName,
  RedactedName,
} from "@/components/profile/RedactedName";
import { parseCallsign } from "@/lib/parse-callsign";
import type { RosterMember } from "@/lib/discord-roster";

type StaffMemberCardProps = {
  member: RosterMember;
};

function roleNameStyle(color: string | null): React.CSSProperties | undefined {
  if (!color) return undefined;

  return {
    backgroundImage: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 45%, white), ${color})`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
  };
}

export function StaffMemberCard({ member }: StaffMemberCardProps) {
  const redacted = Boolean(member.isClassified);
  const displayRoleColor = redacted ? null : member.roleColor;
  const hasRoleGradient = Boolean(displayRoleColor);
  const showRoleNameColor = hasRoleGradient && !redacted;
  const { callsign, displayName } = parseCallsign(member.name);
  const avatarInitial = avatarInitialFromName(displayName);

  return (
    <RoleColorCardBorder
      color={displayRoleColor}
      enabled={hasRoleGradient}
      radiusClass="rounded-2xl"
    >
      <article className="flex items-center gap-4 p-4" suppressHydrationWarning>
        {!redacted && member.avatarUrl ? (
          <Image
            src={member.avatarUrl}
            alt={displayName}
            width={56}
            height={56}
            className="h-14 w-14 rounded-full border border-white/10 object-cover"
            suppressHydrationWarning
          />
        ) : (
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-semibold text-zinc-300"
            aria-hidden
          >
            {avatarInitial}
          </span>
        )}
        <div className="min-w-0">
          <RedactedName
            name={displayName}
            className={`truncate font-semibold ${
              showRoleNameColor
                ? "role-name-shimmer bg-clip-text text-transparent"
                : redacted
                  ? ""
                  : "text-white"
            }`}
            style={
              showRoleNameColor ? roleNameStyle(displayRoleColor) : undefined
            }
          />
          <p className="truncate text-sm text-zinc-500">
            {redacted
              ? "Compartment: [ CLASSIFIED ]"
              : `@${member.discordUsername}`}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium"
              style={
                displayRoleColor
                  ? ({
                      "--staff-role-color": displayRoleColor,
                      color: "var(--staff-role-color)",
                      borderColor:
                        "color-mix(in srgb, var(--staff-role-color) 33%, transparent)",
                      backgroundColor:
                        "color-mix(in srgb, var(--staff-role-color) 8%, transparent)",
                    } as React.CSSProperties)
                  : undefined
              }
              suppressHydrationWarning
            >
              {redacted ? "Classified" : member.roleName}
            </span>
            {callsign ? (
              <span
                className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold tracking-wide text-zinc-200"
                suppressHydrationWarning
              >
                {callsign}
              </span>
            ) : null}
          </div>
        </div>
      </article>
    </RoleColorCardBorder>
  );
}
