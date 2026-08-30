"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";
import type { SiteSettings } from "@/lib/settings-store";

type SettingsFormProps = {
  initial: SiteSettings;
};

export function SettingsForm({ initial }: SettingsFormProps) {
  const [siteName, setSiteName] = useState(initial.siteName);
  const [tagline, setTagline] = useState(initial.tagline);
  const [discordInvite, setDiscordInvite] = useState(initial.discordInvite);
  const [announcement, setAnnouncement] = useState(initial.announcement);
  const [featuredMemberIds, setFeaturedMemberIds] = useState(
    initial.featuredMemberIds,
  );
  const [registrationOpen, setRegistrationOpen] = useState(
    initial.registrationOpen,
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    initial.maintenanceMode,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteName,
          tagline,
          discordInvite,
          announcement,
          featuredMemberIds,
          registrationOpen,
          maintenanceMode,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        settings?: SiteSettings;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save settings.");
      }

      // Sync local state with what was persisted (trimmed/coerced server-side).
      if (data.settings) {
        setSiteName(data.settings.siteName);
        setTagline(data.settings.tagline);
        setDiscordInvite(data.settings.discordInvite);
        setAnnouncement(data.settings.announcement);
        setFeaturedMemberIds(data.settings.featuredMemberIds);
        setRegistrationOpen(data.settings.registrationOpen);
        setMaintenanceMode(data.settings.maintenanceMode);
      }
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-border bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6">
      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          Settings saved.
        </p>
      ) : null}

      <div className="space-y-2">
        <label htmlFor="siteName" className="block text-sm font-medium text-zinc-300">
          Site name
        </label>
        <input
          id="siteName"
          type="text"
          value={siteName}
          onChange={(e) => setSiteName(e.target.value)}
          className={inputClass}
          placeholder="Leonida State"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="tagline" className="block text-sm font-medium text-zinc-300">
          Tagline
        </label>
        <input
          id="tagline"
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className={inputClass}
          placeholder="Serious Roleplay. Real stories."
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="discordInvite"
          className="block text-sm font-medium text-zinc-300"
        >
          Discord invite
        </label>
        <input
          id="discordInvite"
          type="text"
          value={discordInvite}
          onChange={(e) => setDiscordInvite(e.target.value)}
          className={inputClass}
          placeholder="https://discord.gg/..."
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="announcement"
          className="block text-sm font-medium text-zinc-300"
        >
          Announcement
        </label>
        <textarea
          id="announcement"
          value={announcement}
          onChange={(e) => setAnnouncement(e.target.value)}
          rows={3}
          className={cn(inputClass, "resize-y")}
          placeholder="Optional site-wide notice (leave blank to hide)."
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="featuredMemberIds"
          className="block text-sm font-medium text-zinc-300"
        >
          Featured citizen Discord IDs
        </label>
        <input
          id="featuredMemberIds"
          type="text"
          value={featuredMemberIds}
          onChange={(e) => setFeaturedMemberIds(e.target.value)}
          className={inputClass}
          placeholder="e.g. 285936007654932481, 1468060196394762453"
        />
        <p className="text-xs text-zinc-500">
          Comma-separated Discord user IDs from profile URLs (/profile/…). Up to
          three appear on the homepage.
        </p>
      </div>

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={registrationOpen}
          onChange={(e) => setRegistrationOpen(e.target.checked)}
          className="mt-0.5 h-4 w-4 cursor-pointer rounded border-border bg-white/[0.04] text-violet-500 focus:ring-2 focus:ring-violet-500/50 focus:ring-offset-0"
        />
        <span className="text-sm">
          <span className="font-medium text-white">Registration open</span>
          <span className="mt-0.5 block text-zinc-400">
            Allow new citizens to register / apply.
          </span>
        </span>
      </label>

      {/* Maintenance toggle — kept visually distinct with a clear warning. */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="mt-0.5 h-4 w-4 cursor-pointer rounded border-amber-500/40 bg-white/[0.04] text-amber-500 focus:ring-2 focus:ring-amber-500/50 focus:ring-offset-0"
          />
          <span className="text-sm">
            <span className="font-medium text-amber-200">Maintenance mode</span>
            <span className="mt-0.5 block text-amber-200/80">
              Enabling this hides the site from non-admins — visitors see the
              maintenance screen until you turn it back off.
            </span>
          </span>
        </label>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className={cn(
            "rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500",
            saving && "cursor-not-allowed opacity-60",
          )}
        >
          {saving ? "Saving..." : "Save settings"}
        </button>
      </div>
    </form>
  );
}
