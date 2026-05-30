"use client";

import { useEffect, useState } from "react";
import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";

type Application = {
  id: number;
  discordUsername: string;
  discordId: string;
  inGameName: string;
  status: string;
  experience: string;
  whyStaff: string;
  createdAt: string;
  reviewedBy: string | null;
};

type StaffUser = {
  userId: number;
  discordId: string;
  discordUsername: string;
  displayName: string;
};

const STATUS_COLORS: Record<string, string> = {
  pending: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  accepted: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  denied: "text-red-400 border-red-500/30 bg-red-500/10",
  under_review: "text-blue-400 border-blue-500/30 bg-blue-500/10",
};

export default function StaffReviewPage() {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [isReviewer, setIsReviewer] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    // Read the one-time OAuth result from the URL after hydration, then strip
    // it. Doing this in a lazy useState initializer would touch window during
    // render and cause a hydration mismatch on the error-redirect load, so the
    // post-hydration effect is intentional here.
    const params = new URLSearchParams(window.location.search);
    const auth = params.get("auth");
    const authMessage = params.get("message");

    if (auth === "error") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- see note above
      setError(authMessage ?? "Discord sign-in failed.");
    }

    if (auth) {
      window.history.replaceState({}, "", "/staff/review");
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, []);

  useEffect(() => {
    if (!user || !isReviewer) return;
    void loadApplications();
  }, [user, isReviewer]);

  async function checkSession() {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/staff", { credentials: "include" });
      if (response.ok) {
        const data = (await response.json()) as {
          user: StaffUser | null;
          isReviewer?: boolean;
        };
        setUser(data.user);
        setIsReviewer(Boolean(data.isReviewer));
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadApplications() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/applications", {
        credentials: "include",
      });
      const data = (await response.json()) as {
        applications?: Application[];
        error?: string;
      };
      if (response.status === 401) {
        // Session expired — drop back to the sign-in view.
        setUser(null);
        setIsReviewer(false);
        return;
      }
      if (!response.ok) throw new Error(data.error ?? "Failed to load applications.");
      setApplications(data.applications ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Failed to load applications.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/staff", { method: "DELETE", credentials: "include" });
    setUser(null);
    setIsReviewer(false);
    setApplications([]);
  }

  async function review(id: number, action: "accept" | "deny" | "review") {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/applications/${id}/review`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json()) as {
        error?: string;
        status?: string;
        roleAssigned?: boolean;
        roleError?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Review failed.");

      await loadApplications();

      if (action === "accept" && data.roleAssigned === false) {
        setError(
          `Marked as ${data.status}, but could not assign the Discord role. ${data.roleError ?? "Check that the applicant is in the server and the bot can manage roles."}`,
        );
      }
    } catch (reviewError) {
      setError(
        reviewError instanceof Error ? reviewError.message : "Review failed.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Staff only"
        title="Review applications"
        description="Sign in with Discord to review staff applications. Only members with reviewer roles can access this page."
      />

      {loading && !user ? (
        <p className="mt-10 text-zinc-400">Loading...</p>
      ) : !user ? (
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              Use the Discord account that has reviewer permissions in the server.
            </p>
            <a
              href="/api/auth/discord"
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-current"
              >
                <path d="M20.317 4.369A19.791 19.791 0 0 0 16.885 3.2a13.237 13.237 0 0 0-.635 1.315 18.027 18.027 0 0 0-5.487 0 12.64 12.64 0 0 0-.635-1.315A19.736 19.736 0 0 0 3.677 4.37C1.453 7.885.863 11.337 1.088 14.731c2.063 1.524 4.062 2.451 6.013 3.061a14.978 14.978 0 0 0 1.285-2.081 12.878 12.878 0 0 1-2.032-.974c.172-.125.34-.256.502-.392 3.907 1.823 8.135 1.823 11.998 0 .163.136.33.267.502.392a12.877 12.877 0 0 1-2.031.974 14.978 14.978 0 0 0 1.285 2.081c1.951-.61 3.95-1.537 6.013-3.061.276-3.912-.474-7.327-2.223-10.362ZM8.02 13.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.956 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.946 2.419-2.157 2.419Z" />
              </svg>
              Sign in with Discord
            </a>
          </ContentCard>

          {error ? (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : null}
        </div>
      ) : !isReviewer ? (
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              Signed in as{" "}
              <span className="text-white">
                {user.displayName} (@{user.discordUsername})
              </span>
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              Your Discord account doesn&apos;t have a reviewer role, so you
              can&apos;t review applications. If this seems wrong, ask an admin
              about your roles, then sign out and back in.
            </p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-5 text-sm text-zinc-400 hover:text-zinc-200"
            >
              Sign out
            </button>
          </ContentCard>
        </div>
      ) : (
        <div className="mt-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-zinc-500">
              Signed in as{" "}
              <span className="text-zinc-300">
                {user.displayName} (@{user.discordUsername})
              </span>
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => void loadApplications()}
                className="text-sm text-violet-300 hover:text-violet-200"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="text-sm text-zinc-400 hover:text-zinc-200"
              >
                Sign out
              </button>
            </div>
          </div>

          {error ? (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : null}

          {loading ? (
            <p className="text-zinc-400">Loading applications...</p>
          ) : applications.length === 0 ? (
            <p className="text-zinc-400">No applications yet.</p>
          ) : (
            applications.map((app) => (
              <ContentCard key={app.id} className="p-6 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      {app.discordUsername}{" "}
                      <span className="text-zinc-500">({app.inGameName})</span>
                    </h2>
                    <p className="mt-1 text-sm text-zinc-500">
                      Discord ID: {app.discordId} · Applied {app.createdAt}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-medium uppercase ${STATUS_COLORS[app.status] ?? STATUS_COLORS.pending}`}
                  >
                    {app.status.replace("_", " ")}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 text-sm text-zinc-400 sm:grid-cols-2">
                  <p>
                    <span className="text-zinc-500">Experience:</span>{" "}
                    {app.experience.slice(0, 120)}
                    {app.experience.length > 120 ? "..." : ""}
                  </p>
                  <p>
                    <span className="text-zinc-500">Why staff:</span>{" "}
                    {app.whyStaff.slice(0, 120)}
                    {app.whyStaff.length > 120 ? "..." : ""}
                  </p>
                </div>

                {app.reviewedBy ? (
                  <p className="mt-3 text-sm text-zinc-500">
                    Reviewed by {app.reviewedBy}
                  </p>
                ) : null}

                {(app.status === "pending" || app.status === "under_review") && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busyId === app.id}
                      onClick={() => void review(app.id, "accept")}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={busyId === app.id}
                      onClick={() => void review(app.id, "deny")}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                    >
                      Deny
                    </button>
                    <button
                      type="button"
                      disabled={busyId === app.id}
                      onClick={() => void review(app.id, "review")}
                      className="rounded-lg bg-zinc-600 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-500 disabled:opacity-50"
                    >
                      Under Review
                    </button>
                  </div>
                )}
              </ContentCard>
            ))
          )}
        </div>
      )}
    </PageContainer>
  );
}
