import Image from "next/image";
import Link from "next/link";

import type { MemberListItem } from "@/lib/staff-users";
import { isOnline } from "@/lib/online";
import { roleLabel } from "@/lib/roles";

type MemberCardProps = {
  member: MemberListItem;
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

export function MemberCard({ member }: MemberCardProps) {
  const online = isOnline(member.lastActive);
  const label = roleLabel(member.role);

  return (
    <Link
      href={`/profile/${member.discordId}`}
      className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition hover:border-white/20 hover:bg-white/[0.05]"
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
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-white">
            {member.name}
          </p>
          {label ? (
            <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
              {label}
            </span>
          ) : null}
        </div>
        <p className="truncate text-xs text-zinc-500">@{member.discordId}</p>
      </div>
    </Link>
  );
}
