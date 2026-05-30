"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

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
  email: string;
  displayName: string;
};

const STATUS_COLORS: Record<string, string> = {
  pending: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  accepted: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  denied: "text-red-400 border-red-500/30 bg-red-500/10",
  under_review: "text-blue-400 border-blue-500/30 bg-blue-500/10",
};

export default function StaffReviewPage() {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [user, setUser] = useState<StaffUser | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [resending, setResending] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verify = params.get("verify");
    const verifyEmail = params.get("email");
    const verifyMessage = params.get("message");

    if (verify === "success" && verifyEmail) {
      setNotice(`Email verified for ${verifyEmail}. You can sign in now.`);
      setEmail(verifyEmail);
      setMode("login");
    } else if (verify === "error") {
      setError(verifyMessage ?? "Verification link is invalid or expired.");
      setMode("login");
    } else if (verify === "missing") {
      setError("Verification link is missing.");
      setMode("login");
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadApplications();
  }, [user]);

  async function checkSession() {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/staff", { credentials: "include" });
      if (response.ok) {
        const data = (await response.json()) as { user: StaffUser | null };
        setUser(data.user);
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
      if (!response.ok) throw new Error(data.error ?? "Failed to load applications.");
      setApplications(data.applications ?? []);
    } catch (loadError) {
      setUser(null);
      setError(
        loadError instanceof Error ? loadError.message : "Failed to load applications.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/auth/staff", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, displayName }),
      });
      const data = (await response.json()) as {
        message?: string;
        email?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Registration failed.");
      setNotice(
        data.message ?? "Check your email for a verification link before signing in.",
      );
      setMode("login");
      setPassword("");
      setDisplayName("");
    } catch (registerError) {
      setError(
        registerError instanceof Error ? registerError.message : "Registration failed.",
      );
    }
  }

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/auth/staff", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as {
        user?: StaffUser;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Login failed.");
      }
      setUser(data.user ?? null);
      setPassword("");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Login failed.");
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/auth/staff", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not resend verification email.");
      setNotice(data.message ?? "Verification email sent.");
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : "Could not resend verification email.",
      );
    } finally {
      setResending(false);
    }
  }

  async function handleForgotPassword(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSendingReset(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not send reset email.");
      setNotice(
        data.message ??
          "If an account exists for that email, a password reset link has been sent.",
      );
      setMode("login");
    } catch (forgotError) {
      setError(
        forgotError instanceof Error ? forgotError.message : "Could not send reset email.",
      );
    } finally {
      setSendingReset(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/staff", { method: "DELETE", credentials: "include" });
    setUser(null);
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
    <>
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <p className="text-sm font-medium uppercase tracking-wider text-violet-400">
            Staff only
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Review applications
          </h1>
          <p className="mt-2 text-zinc-400">
            Each staff member signs in with their own account so reviews show who
            accepted, denied, or marked an application.
          </p>

          {loading && !user ? (
            <p className="mt-8 text-zinc-400">Loading...</p>
          ) : !user ? (
            <div className="mt-8 max-w-md">
              {mode !== "forgot" ? (
                <div className="mb-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                      setNotice(null);
                    }}
                    className={`rounded-lg px-4 py-2 text-sm font-medium ${
                      mode === "login"
                        ? "bg-violet-600 text-white"
                        : "bg-white/5 text-zinc-400"
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                      setNotice(null);
                    }}
                    className={`rounded-lg px-4 py-2 text-sm font-medium ${
                      mode === "register"
                        ? "bg-violet-600 text-white"
                        : "bg-white/5 text-zinc-400"
                    }`}
                  >
                    Create account
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setNotice(null);
                  }}
                  className="mb-4 text-sm text-violet-300 hover:text-violet-200"
                >
                  Back to sign in
                </button>
              )}

              <form
                onSubmit={
                  mode === "login"
                    ? handleLogin
                    : mode === "register"
                      ? handleRegister
                      : handleForgotPassword
                }
                className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6"
              >
                {mode === "forgot" ? (
                  <p className="text-sm text-zinc-400">
                    Enter your account email and we&apos;ll send you a link to reset
                    your password.
                  </p>
                ) : null}

                {mode === "register" ? (
                  <label className="block space-y-2">
                    <span className="text-sm text-zinc-300">Display name</span>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your staff name"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500/50"
                      required
                    />
                  </label>
                ) : null}

                <label className="block space-y-2">
                  <span className="text-sm text-zinc-300">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500/50"
                    required
                  />
                </label>

                {mode !== "forgot" ? (
                  <label className="block space-y-2">
                    <span className="text-sm text-zinc-300">Password</span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={8}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500/50"
                      required
                    />
                  </label>
                ) : null}

                <button
                  type="submit"
                  disabled={sendingReset}
                  className="w-full rounded-lg bg-violet-600 px-5 py-2.5 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
                >
                  {mode === "login"
                    ? "Sign in"
                    : mode === "register"
                      ? "Create account"
                      : sendingReset
                        ? "Sending..."
                        : "Send reset link"}
                </button>

                {mode === "login" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setNotice(null);
                      }}
                      className="w-full text-sm text-violet-300 hover:text-violet-200"
                    >
                      Forgot password?
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleResendVerification()}
                      disabled={resending}
                      className="w-full text-sm text-zinc-400 hover:text-zinc-200 disabled:opacity-50"
                    >
                      {resending ? "Sending..." : "Resend verification email"}
                    </button>
                  </>
                ) : null}
              </form>

              {notice ? (
                <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                  {notice}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-zinc-500">
                  Signed in as{" "}
                  <span className="text-zinc-300">
                    {user.displayName} ({user.email})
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
                  <article
                    key={app.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
                  >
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
                  </article>
                ))
              )}
            </div>
          )}

          {!user && error ? (
            <div className="mt-4 max-w-md rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}
