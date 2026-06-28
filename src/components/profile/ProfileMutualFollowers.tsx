import Link from "next/link";

import type { ProfileUserCard } from "@/lib/profile-types";
import { RedactedName } from "@/components/profile/RedactedName";

type ProfileMutualFollowersProps = {
  users: ProfileUserCard[];
};

export function ProfileMutualFollowers({ users }: ProfileMutualFollowersProps) {
  if (users.length === 0) return null;

  const preview = users.slice(0, 3);
  const remaining = users.length - preview.length;

  return (
    <p className="mt-2 text-sm text-zinc-400">
      Followed by{" "}
      {preview.map((user, index) => (
        <span key={user.discordId}>
          {index > 0 ? (index === preview.length - 1 ? " and " : ", ") : null}
          <Link
            href={`/profile/${user.discordId}`}
            className="font-medium text-violet-300 transition hover:text-violet-200"
          >
            <RedactedName name={user.name} />
          </Link>
        </span>
      ))}
      {remaining > 0 ? (
        <span className="text-zinc-500">{` and ${remaining} other${remaining === 1 ? "" : "s"} you follow`}</span>
      ) : null}
    </p>
  );
}
