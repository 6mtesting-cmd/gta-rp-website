"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [valid, setValid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resetToken = params.get("token")?.trim() ?? "";
    setToken(resetToken);

    if (!resetToken) {
      setChecking(false);
      setError("Reset link is missing.");
      return;
    }

    void (async () => {
      try {
        const response = await fetch(
          `/api/auth/reset-password?token=${encodeURIComponent(resetToken)}`,
        );
        const data = (await response.json()) as { valid?: boolean; error?: string };
        if (!response.ok || !data.valid) {
          setError(data.error ?? "This reset link is invalid or expired.");
          setValid(false);
        } else {
          setValid(true);
        }
      } catch {
        setError("Could not validate reset link.");
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not reset password.");
      setNotice(data.message ?? "Password updated.");
      setValid(false);
      setPassword("");
      setConfirmPassword("");
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not reset password.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
          <p className="text-sm font-medium uppercase tracking-wider text-violet-400">
            Staff only
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">Reset password</h1>
          <p className="mt-2 text-zinc-400">
            Choose a new password for your staff review account.
          </p>

          {checking ? (
            <p className="mt-8 text-zinc-400">Checking reset link...</p>
          ) : notice ? (
            <div className="mt-8 space-y-4">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                {notice}
              </div>
              <Link
                href="/staff/review"
                className="inline-flex rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-500"
              >
                Back to sign in
              </Link>
            </div>
          ) : valid ? (
            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6"
            >
              <label className="block space-y-2">
                <span className="text-sm text-zinc-300">New password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500/50"
                  required
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm text-zinc-300">Confirm password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500/50"
                  required
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-violet-600 px-5 py-2.5 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
              >
                {submitting ? "Updating..." : "Update password"}
              </button>
            </form>
          ) : null}

          {error ? (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : null}

          {!checking && !notice ? (
            <Link
              href="/staff/review"
              className="mt-6 inline-block text-sm text-violet-300 hover:text-violet-200"
            >
              Back to sign in
            </Link>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}
