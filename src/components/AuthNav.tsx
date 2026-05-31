"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type AuthUser = {
  userId: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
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
};

function isDiscordCdn(url: string | null): url is string {
  return Boolean(url && url.startsWith("https://cdn.discordapp.com"));
}

function returnToPath(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}` || "/";
}

export function AuthNav() {
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReviewer, setIsReviewer] = useState(false);
  const [permissions, setPermissions] = useState<AuthPermissions | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/auth/staff", {
          credentials: "include",
        });
        if (!active) return;
        if (response.ok) {
          const data = (await response.json()) as StaffWhoamiResponse;
          setUser(data.user);
          setIsReviewer(Boolean(data.isReviewer));
          setPermissions(data.permissions ?? null);
        }
      } catch {
        // Treat any failure as signed-out.
      } finally {
        if (active) setLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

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
      setIsReviewer(false);
      setPermissions(null);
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
        className="rounded-lg bg-[#5865F2] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#4752C4] sm:px-4"
        suppressHydrationWarning
      >
        Sign in
      </a>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center rounded-full border border-border transition hover:border-white/25"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
      >
        {isDiscordCdn(user.image) ? (
          <Image
            src={user.image}
            alt={user.displayName}
            width={36}
            height={36}
            className="h-9 w-9 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm font-bold text-white">
            {user.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 min-w-[200px] pt-2">
          <div className="rounded-xl border border-border bg-background py-1 shadow-xl shadow-black/40">
            <div className="border-b border-border px-4 py-2.5">
              <p className="truncate text-sm font-medium text-white">
                {user.displayName}
              </p>
              <p className="truncate text-xs text-zinc-500">
                @{user.discordUsername}
              </p>
            </div>
            <Link
              href={`/profile/${user.discordId}`}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              My Profile
            </Link>
            {isReviewer ? (
              <Link
                href="/staff/review"
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                Staff Review
              </Link>
            ) : null}
            {permissions?.isStaff ? (
              <Link
                href="/staff"
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                Staff Portal
              </Link>
            ) : null}
            {permissions?.isAdmin ? (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                Admin
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="block w-full px-4 py-2.5 text-left text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
