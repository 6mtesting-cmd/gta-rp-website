"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import type { AppNotification } from "@/lib/notification-types";

const POLL_INTERVAL_MS = 45_000;

function relativeTime(value: string): string {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const diffSeconds = Math.round((Date.now() - then) / 1000);
  if (diffSeconds < 45) return "just now";

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
    ["second", 1],
  ];

  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, secondsInUnit] of units) {
    if (Math.abs(diffSeconds) >= secondsInUnit || unit === "second") {
      const amount = Math.round(diffSeconds / secondsInUnit);
      return formatter.format(-amount, unit);
    }
  }
  return "just now";
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications/unread-count", {
        credentials: "include",
      });
      if (!response.ok) return;
      const data = (await response.json()) as { count: number };
      setCount(data.count ?? 0);
    } catch {
      // Ignore transient poll failures.
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/notifications", {
        credentials: "include",
      });
      if (!response.ok) return;
      const data = (await response.json()) as {
        notifications: AppNotification[];
      };
      setNotifications(data.notifications ?? []);
    } catch {
      // Leave the previous list in place on failure.
    } finally {
      setLoading(false);
    }
  }, []);

  // Poll the unread count on mount and on an interval.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- poll loop; setState runs inside the async fetch
    void refreshCount();
    const interval = setInterval(() => {
      void refreshCount();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refreshCount]);

  // Close on outside click (mirrors NavDropdown / AuthNav).
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleOpen() {
    setOpen((current) => {
      const next = !current;
      if (next) void loadList();
      return next;
    });
  }

  async function handleNotificationClick(notification: AppNotification) {
    if (!notification.read) {
      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, read: true } : item,
        ),
      );
      setCount((current) => Math.max(0, current - 1));
      try {
        await fetch(`/api/notifications/${notification.id}`, {
          method: "PATCH",
          credentials: "include",
        });
      } catch {
        // Optimistic update stands; the next poll will reconcile.
      }
    }

    if (notification.link) {
      setOpen(false);
      window.location.assign(notification.link);
    }
  }

  async function handleMarkAllRead() {
    setNotifications((current) =>
      current.map((item) => ({ ...item, read: true })),
    );
    setCount(0);
    try {
      await fetch("/api/notifications/read-all", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Reconcile via the next poll.
    } finally {
      void refreshCount();
    }
  }

  const badgeLabel = count > 99 ? "99+" : String(count);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border text-zinc-300 transition hover:border-white/25 hover:text-white"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={
          count > 0 ? `Notifications (${count} unread)` : "Notifications"
        }
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[18px] w-[18px]"
          aria-hidden
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {count > 0 ? (
          <span
            className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1 text-[10px] font-bold leading-none text-white"
            aria-hidden
          >
            {badgeLabel}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 w-80 max-w-[calc(100vw-2rem)] pt-2">
          <div className="overflow-hidden rounded-xl border border-border bg-background shadow-xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <p className="text-sm font-medium text-white">Notifications</p>
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                disabled={count === 0}
                className="text-xs font-medium text-zinc-400 transition hover:text-white disabled:cursor-default disabled:opacity-40 disabled:hover:text-zinc-400"
              >
                Mark all read
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-zinc-500">
                  Loading...
                </p>
              ) : notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-zinc-500">
                  No notifications yet.
                </p>
              ) : (
                <ul>
                  {notifications.map((notification) => (
                    <li key={notification.id}>
                      <button
                        type="button"
                        onClick={() =>
                          void handleNotificationClick(notification)
                        }
                        className={cn(
                          "block w-full border-b border-border px-4 py-3 text-left transition last:border-b-0 hover:bg-white/5",
                          !notification.read && "bg-white/[0.03]",
                        )}
                      >
                        <div className="flex items-start gap-2">
                          {!notification.read ? (
                            <span
                              className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                              aria-hidden
                            />
                          ) : (
                            <span
                              className="mt-1.5 h-2 w-2 flex-shrink-0"
                              aria-hidden
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                "text-sm",
                                notification.read
                                  ? "text-zinc-400"
                                  : "text-white",
                              )}
                            >
                              {notification.message}
                            </p>
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {relativeTime(notification.createdAt)}
                            </p>
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
