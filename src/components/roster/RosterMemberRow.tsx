import Image from "next/image";

import type { RosterMemberCard } from "@/lib/roster-types";
import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
import { StatusBadge } from "@/components/roster/StatusBadge";
import {
  avatarInitialFromName,
  RedactedName,
} from "@/components/profile/RedactedName";
import { isRedactedDisplayName } from "@/lib/classified-display";

type RosterMemberRowProps = {
  member: RosterMemberCard;
  isPolice?: boolean;
  showRank?: boolean;
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

function roleNameStyle(color: string | null): React.CSSProperties | undefined {
  if (!color) return undefined;

  return {
    backgroundImage: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 45%, white), ${color})`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
  };
}

export function RosterMemberRow({
  member,
  isPolice = false,
  showRank = true,
}: RosterMemberRowProps) {
  const hasRoleGradient = Boolean(member.roleColor) && !member.isClassified;
  const name = member.name || "Unknown member";
  const redacted = member.isClassified || isRedactedDisplayName(name);
  const avatarInitial = avatarInitialFromName(name);

  return (
    <RoleColorCardBorder
      color={member.roleColor}
      enabled={hasRoleGradient}
      radiusClass="rounded-2xl"
    >
      <article className="flex items-center gap-4 p-4" suppressHydrationWarning>
      {isDiscordCdn(member.image) ? (
        <Image
          src={member.image}
          alt={name}
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-full border border-white/10 object-cover"
          suppressHydrationWarning
        />
      ) : member.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- non-Discord host, plain img by design
        <img
          src={member.image}
          alt={name}
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-full border border-white/10 object-cover"
        />
      ) : (
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-lg font-bold text-white"
          aria-hidden
        >
          {avatarInitial}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <RedactedName
            name={name}
            className={`truncate font-semibold ${
              hasRoleGradient
                ? "role-name-shimmer bg-clip-text text-transparent"
                : redacted
                  ? ""
                  : "text-white"
            }`}
            style={
              hasRoleGradient ? roleNameStyle(member.roleColor) : undefined
            }
          />
          <StatusBadge status={member.status} />
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400">
          {showRank && member.rank ? (
            <span className="text-zinc-300">{member.rank}</span>
          ) : null}
          {isPolice && member.callsign ? (
            <span
              className="inline-flex rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold tracking-wide text-zinc-200"
              suppressHydrationWarning
            >
              {member.callsign}
            </span>
          ) : null}
          {isPolice && member.badgeNumber ? (
            <span className="text-zinc-500">
              Badge #{member.badgeNumber}
            </span>
          ) : null}
          {redacted ? (
            <span className="text-zinc-600">Compartment: [ CLASSIFIED ]</span>
          ) : null}
        </div>

        {member.notes ? (
          <p className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-2.5 py-1.5 text-xs text-amber-200/80">
            <span className="font-medium text-amber-300/90">Staff note:</span>{" "}
            {member.notes}
          </p>
        ) : null}
      </div>
      </article>
    </RoleColorCardBorder>
  );
}
