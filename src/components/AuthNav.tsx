"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { NotificationBell } from "@/components/notifications/NotificationBell";
import { cn } from "@/lib/cn";

const AUTO_SYNC_INTERVAL_MS = 5 * 60 * 1000;

type AuthUser = {
  userId: number;
  discordId: string;
  name: string;
  image: string | null;
};

type AuthPermissions = {
  isAdmin: boolean;
  isWebmaster: boolean;
  isStaff: boolean;
};

type StaffWhoamiResponse = {
  user: AuthUser | null;
  isReviewer?: boolean;
  permissions?: AuthPermissions;
  synced?: boolean;
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

function returnToPath(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}` || "/";
}

function UserAvatarCircle({
  user,
  className,
}: {
  user: AuthUser;
  className?: string;
}) {
  if (isDiscordCdn(user.image)) {
    return (
      <Image
        src={user.image}
        alt={user.name}
        width={36}
        height={36}
        className={cn("h-9 w-9 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm font-bold text-white",
        className,
      )}
    >
      {user.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function AuthNav() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<AuthPermissions | null>(null);
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadSession = useCallback(
    async (options?: { refreshPage?: boolean; force?: boolean }) => {
      try {
        const url = options?.force
          ? "/api/auth/staff?force=1"
          : "/api/auth/staff";
        const response = await fetch(url, {
          credentials: "include",
        });
        if (response.ok) {
          const data = (await response.json()) as StaffWhoamiResponse;
          setUser(data.user);
          setPermissions(data.permissions ?? null);
          if (data.synced && options?.refreshPage !== false) {
            router.refresh();
          }
          return data;
        }

        setUser(null);
        setPermissions(null);
      } catch {
        setUser(null);
        setPermissions(null);
      }

      return null;
    },
    [router],
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      await loadSession();
      if (active) setLoaded(true);
    }

    void bootstrap();

    const interval = window.setInterval(() => {
      void loadSession();
    }, AUTO_SYNC_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void loadSession({ force: true });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadSession]);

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

  async function handleSignOut() {
    setOpen(false);
    try {
      await fetch("/api/auth/staff", {
        method: "DELETE",
        credentials: "include",
      });
    } finally {
      setUser(null);
      setPermissions(null);
    }
  }

  // Re-sync Discord roles/avatar/name on demand (no re-login). Updates the menu
  // in place from the response.
  async function handleRefreshRoles() {
    setRefreshing(true);
    setRefreshMsg(null);
    try {
      const response = await fetch("/api/auth/refresh-roles", {
        method: "POST",
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as {
        user?: AuthUser;
        permissions?: AuthPermissions;
        inServer?: boolean | null;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Failed to refresh roles.");
      if (data.user) setUser(data.user);
      if (data.permissions) setPermissions(data.permissions);
      router.refresh();
      setRefreshMsg(
        data.inServer === false
          ? "You're not in the Discord server — staff role cleared."
          : "Roles updated.",
      );
    } catch (error) {
      setRefreshMsg(
        error instanceof Error ? error.message : "Failed to refresh roles.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  // Stable placeholder until the session resolves, to avoid hydration mismatch.
  if (!loaded) {
    return (
      <span
        className="h-9 w-9 rounded-full border border-border bg-white/[0.04]"
        aria-hidden
        suppressHydrationWarning
      />
    );
  }

  if (!user) {
    return (
      <a
        href={`/api/auth/discord?returnTo=${encodeURIComponent(returnToPath())}`}
        className="rounded-lg bg-[#5865F2] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#4752C4] sm:px-4 sm:text-sm"
        suppressHydrationWarning
      >
        Sign in
      </a>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <NotificationBell />
      <Link
        href={`/profile/${user.discordId}`}
        className="rounded-full border border-border transition hover:border-white/25 md:hidden"
        aria-label="My profile"
      >
        <UserAvatarCircle user={user} />
      </Link>
      <div ref={containerRef} className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center rounded-full border border-border transition hover:border-white/25"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
      >
        <UserAvatarCircle user={user} />
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 min-w-[200px] pt-2">
          <div className="rounded-xl border border-border bg-background py-1 shadow-xl shadow-black/40">
            <div className="border-b border-border px-4 py-2.5">
              <p className="truncate text-sm font-medium text-white">
                {user.name}
              </p>
              <p className="truncate text-xs text-zinc-500">
                @{user.discordId}
              </p>
            </div>
            <Link
              href={`/profile/${user.discordId}`}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              My Profile
            </Link>
            <button
              type="button"
              onClick={() => void handleRefreshRoles()}
              disabled={refreshing}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white disabled:opacity-60"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={cn("h-4 w-4", refreshing && "animate-spin")}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
              {refreshing ? "Refreshing…" : "Refresh Roles"}
            </button>
            {refreshMsg ? (
              <p className="px-4 pb-1.5 text-xs text-zinc-500">{refreshMsg}</p>
            ) : null}

            {permissions?.isStaff || permissions?.isAdmin ? (
              <>
                <p className="border-t border-border px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                  Staff
                </p>
                {permissions?.isStaff ? (
                  <Link
                    href="/staff"
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
                  >
                    Staff Panel
                  </Link>
                ) : null}
                {permissions?.isAdmin ? (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
                  >
                    Admin Panel
                  </Link>
                ) : null}
              </>
            ) : null}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="block w-full border-t border-border px-4 py-2.5 text-left text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
