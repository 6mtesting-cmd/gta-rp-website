"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type AuthUser = {
  discordId: string;
  name: string;
};

type AuthPermissions = {
  isAdmin: boolean;
  isStaff: boolean;
};

type StaffWhoamiResponse = {
  user: AuthUser | null;
  permissions?: AuthPermissions;
};

type AuthNavMobileDrawerLinksProps = {
  onNavigate?: () => void;
};

export function AuthNavMobileDrawerLinks({
  onNavigate,
}: AuthNavMobileDrawerLinksProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<AuthPermissions | null>(null);

  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/staff", { credentials: "include" });
      if (!response.ok) {
        setUser(null);
        setPermissions(null);
        return;
      }

      const data = (await response.json()) as StaffWhoamiResponse;
      setUser(data.user);
      setPermissions(data.permissions ?? null);
    } catch {
      setUser(null);
      setPermissions(null);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  if (!user) return null;

  async function handleSignOut() {
    onNavigate?.();
    try {
      await fetch("/api/auth/staff", {
        method: "DELETE",
        credentials: "include",
      });
    } finally {
      setUser(null);
      setPermissions(null);
      router.refresh();
    }
  }

  return (
    <>
      <li className="my-2 border-t border-border pt-2">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
          Account
        </p>
      </li>
      {permissions?.isStaff ? (
        <li>
          <Link
            href="/staff"
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            onClick={onNavigate}
          >
            Staff Panel
          </Link>
        </li>
      ) : null}
      {permissions?.isAdmin ? (
        <li>
          <Link
            href="/admin"
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            onClick={onNavigate}
          >
            Admin Panel
          </Link>
        </li>
      ) : null}
      <li>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
        >
          Sign out
        </button>
      </li>
    </>
  );
}
