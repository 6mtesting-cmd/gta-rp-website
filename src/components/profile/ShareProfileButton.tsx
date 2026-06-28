"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

type ShareProfileButtonProps = {
  discordId: string;
  className?: string;
};

export function ShareProfileButton({
  discordId,
  className,
}: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/profile/${discordId}`
        : `/profile/${discordId}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for browsers that block clipboard access.
      window.prompt("Copy profile link:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-white/[0.06] px-3 py-2 text-sm font-medium text-white transition hover:bg-white/10",
        className,
      )}
      aria-label={copied ? "Profile link copied" : "Copy profile link"}
    >
      {copied ? (
        <>
          <span aria-hidden>✓</span>
          Copied
        </>
      ) : (
        <>
          <span aria-hidden>⎘</span>
          Share
        </>
      )}
    </button>
  );
}
