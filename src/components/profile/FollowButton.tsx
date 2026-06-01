"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/cn";

type FollowButtonProps = {
  discordId: string;
  initialFollowing: boolean;
  initialCount: number;
};

export function FollowButton({
  discordId,
  initialFollowing,
  initialCount,
}: FollowButtonProps) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [inFlight, setInFlight] = useState(false);
  const [error, setError] = useState(false);
  const [, startTransition] = useTransition();

  async function toggle() {
    if (inFlight) return;

    const next = !following;
    // Optimistic: flip state and adjust the follower count instantly.
    setFollowing(next);
    setCount((current) => Math.max(0, current + (next ? 1 : -1)));
    setInFlight(true);
    setError(false);

    try {
      const response = await fetch(`/api/profile/${discordId}/follow`, {
        method: next ? "POST" : "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Request failed");
      // Re-sync server data once the request settles.
      startTransition(() => router.refresh());
    } catch {
      // Revert optimistic state on failure.
      setFollowing(!next);
      setCount((current) => Math.max(0, current + (next ? -1 : 1)));
      setError(true);
    } finally {
      setInFlight(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={inFlight}
        aria-pressed={following}
        title={`${count} ${count === 1 ? "follower" : "followers"}`}
        className={cn(
          "group rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-60",
          following
            ? "border border-border bg-white/[0.06] text-white hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300"
            : "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:from-violet-500 hover:to-fuchsia-500",
        )}
      >
        {following ? (
          <>
            <span className="group-hover:hidden">Following</span>
            <span className="hidden group-hover:inline">Unfollow</span>
          </>
        ) : (
          "Follow"
        )}
      </button>
      {error ? (
        <span className="text-xs text-red-400">Something went wrong.</span>
      ) : null}
    </div>
  );
}
