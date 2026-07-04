import Link from "next/link";

type CommunitySnapshotProps = {
  memberCount: number;
  onlineCount: number;
};

export function CommunitySnapshot({
  memberCount,
  onlineCount,
}: CommunitySnapshotProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-border bg-surface p-5 text-center">
        <p className="text-3xl font-bold text-white">{memberCount.toLocaleString()}</p>
        <p className="mt-1 text-sm text-zinc-400">Members on the site</p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5 text-center">
        <p className="text-3xl font-bold text-emerald-300">{onlineCount.toLocaleString()}</p>
        <p className="mt-1 text-sm text-zinc-400">Online now</p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5 text-center sm:flex sm:flex-col sm:justify-center">
        <Link
          href="/members"
          className="text-sm font-semibold text-violet-300 transition hover:text-violet-200"
        >
          Browse the directory
        </Link>
        <p className="mt-1 text-sm text-zinc-500">Find people and profiles</p>
      </div>
    </div>
  );
}
