type CommunitySnapshotProps = {
  memberCount: number;
  onlineCount: number;
  staffCount: number;
};

export function CommunitySnapshot({
  memberCount,
  onlineCount,
  staffCount,
}: CommunitySnapshotProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-border bg-surface p-5 text-center">
        <p className="text-3xl font-bold text-white">{memberCount.toLocaleString()}</p>
        <p className="mt-1 text-sm text-zinc-400">Citizens on the site</p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5 text-center">
        <p className="text-3xl font-bold text-emerald-300">{onlineCount.toLocaleString()}</p>
        <p className="mt-1 text-sm text-zinc-400">Online now</p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5 text-center">
        <p className="text-3xl font-bold text-violet-300">{staffCount.toLocaleString()}</p>
        <p className="mt-1 text-sm text-zinc-400">Staff team</p>
      </div>
    </div>
  );
}
