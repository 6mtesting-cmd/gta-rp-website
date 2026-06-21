import Image from "next/image";
import Link from "next/link";

import type { ProfileUserCard } from "@/lib/profile-types";
import {
  avatarInitialFromName,
  RedactedName,
} from "@/components/profile/RedactedName";

type UserCardListProps = {
  users: ProfileUserCard[];
  emptyLabel?: string;
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

export function UserCardList({ users, emptyLabel }: UserCardListProps) {
  if (users.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        {emptyLabel ?? "Nothing here yet."}
      </p>
    );
  }

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {users.map((user) => {
        const redacted = Boolean(user.isClassified);
        const avatarInitial = avatarInitialFromName(user.name);

        return (
        <li key={user.discordId}>
          <Link
            href={`/profile/${user.discordId}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition hover:border-white/20 hover:bg-white/[0.05]"
          >
            {isDiscordCdn(user.image) ? (
              <Image
                src={user.image}
                alt={user.name}
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
              />
            ) : user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={user.name}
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
                name={user.name}
                className={`truncate text-sm font-medium ${
                  redacted ? "" : "text-white"
                }`}
              />
              <p className="truncate text-xs text-zinc-500">
                {redacted
                  ? "Compartment: [ CLASSIFIED ]"
                  : `@${user.discordId}`}
              </p>
            </div>
          </Link>
        </li>
        );
      })}
    </ul>
  );
}
