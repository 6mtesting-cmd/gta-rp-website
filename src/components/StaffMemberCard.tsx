"use client";

import Image from "next/image";

import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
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
  const hasRoleGradient = Boolean(member.roleColor);
  const { callsign, displayName } = parseCallsign(member.name);

  return (
    <RoleColorCardBorder
      color={member.roleColor}
      enabled={hasRoleGradient}
      radiusClass="rounded-2xl"
    >
      <article className="flex items-center gap-4 p-4" suppressHydrationWarning>
      <Image
        src={member.avatarUrl}
        alt={displayName}
        width={56}
        height={56}
        className="h-14 w-14 rounded-full border border-white/10 object-cover"
        suppressHydrationWarning
      />
      <div className="min-w-0">
        <h3
          className={`truncate font-semibold ${
            hasRoleGradient
              ? "role-name-shimmer bg-clip-text text-transparent"
              : "text-white"
          }`}
          style={hasRoleGradient ? roleNameStyle(member.roleColor) : undefined}
          suppressHydrationWarning
        >
          {displayName}
        </h3>
        <p className="truncate text-sm text-zinc-500">@{member.discordUsername}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span
            className="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium"
            style={
              member.roleColor
                ? ({
                    "--staff-role-color": member.roleColor,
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
            {member.roleName}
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
