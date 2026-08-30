import Image from "next/image";
import Link from "next/link";

import { AccoladeChips } from "@/components/profile/AccoladeChips";
import { RoleColorCardBorder } from "@/components/RoleColorCardBorder";
import { roleColorNameStyle } from "@/lib/discord-role-colors";
import { isRedactedDisplayName } from "@/lib/classified-display";
import {
  avatarInitialFromName,
  RedactedName,
} from "@/components/profile/RedactedName";
import type { RosterMemberCard } from "@/lib/roster-types";
import { ROSTER_STATUS_LABELS } from "@/lib/roster-types";

type RosterMemberRowProps = {
  member: RosterMemberCard;
  isPolice?: boolean;
  showRank?: boolean;
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

function formatSubtitle(
  member: RosterMemberCard,
  isPolice: boolean,
  showRank: boolean,
  redacted: boolean,
): string {
  if (redacted) return "Compartment: [ CLASSIFIED ]";

  const parts: string[] = [];
  if (member.status !== "active") {
    parts.push(ROSTER_STATUS_LABELS[member.status]);
  }
  if (isPolice && member.callsign) {
    parts.push(member.callsign);
  }
  if (isPolice && member.badgeNumber) {
    parts.push(`Badge #${member.badgeNumber}`);
  }
  if (showRank && member.rank) {
    parts.push(member.rank);
  }

  return parts.length > 0 ? parts.join(" · ") : `@${member.discordId}`;
}

export function RosterMemberRow({
  member,
  isPolice = false,
  showRank = true,
}: RosterMemberRowProps) {
  const showRoleBorder = Boolean(member.roleColor);
  const showRoleNameColor = showRoleBorder && !member.isClassified;
  const name = member.name || "Unknown member";
  const redacted = member.isClassified || isRedactedDisplayName(name);
  const avatarInitial = avatarInitialFromName(name);
  const subtitle = formatSubtitle(member, isPolice, showRank, redacted);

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
        {isDiscordCdn(member.image) ? (
          <Image
            src={member.image}
            alt={name}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
            suppressHydrationWarning
          />
        ) : member.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- non-Discord host, plain img by design
          <img
            src={member.image}
            alt={name}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
          />
        ) : (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-semibold text-zinc-300"
            aria-hidden
          >
            {avatarInitial}
          </span>
        )}

        <div className="min-w-0">
          <RedactedName
            name={name}
            className={`truncate text-sm font-medium ${
              showRoleNameColor
                ? "role-name-shimmer bg-clip-text text-transparent"
                : redacted
                  ? ""
                  : "text-white"
            }`}
            style={showRoleNameColor ? roleColorNameStyle(member.roleColor) : undefined}
          />
          <p className="truncate text-xs text-zinc-500">{subtitle}</p>
          <AccoladeChips labels={member.accoladeLabels} hidden={redacted} />
        </div>
      </Link>

      {member.notes ? (
        <p className="mx-3 mb-3 mt-0 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-2.5 py-1.5 text-xs text-amber-200/80">
          <span className="font-medium text-amber-300/90">Staff note:</span>{" "}
          {member.notes}
        </p>
      ) : null}
    </RoleColorCardBorder>
  );
}
