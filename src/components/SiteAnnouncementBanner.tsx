"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "site-announcement-dismissed";

type SiteAnnouncementBannerProps = {
  announcement: string;
};

export function SiteAnnouncementBanner({
  announcement,
}: SiteAnnouncementBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const trimmed = announcement.trim();
    if (!trimmed) {
      setVisible(false);
      return;
    }

    try {
      const dismissed = localStorage.getItem(STORAGE_KEY);
      setVisible(dismissed !== trimmed);
    } catch {
      setVisible(true);
    }
  }, [announcement]);

  if (!visible || !announcement.trim()) {
    return null;
  }

  function dismiss() {
    try {
      localStorage.setItem(STORAGE_KEY, announcement.trim());
    } catch {
      // ignore storage failures
    }
    setVisible(false);
  }

  return (
    <div className="border-b border-amber-500/20 bg-gradient-to-r from-amber-600/10 via-amber-500/[0.07] to-amber-600/10">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-2.5 sm:items-center sm:px-6">
        <p className="min-w-0 flex-1 text-center text-xs leading-relaxed text-amber-100/90 sm:text-left sm:text-sm">
          <span className="mr-2 font-semibold uppercase tracking-wider text-amber-300">
            Notice
          </span>
          {announcement.trim()}
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 rounded-lg border border-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-200/80 transition hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-100"
          aria-label="Dismiss announcement"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
