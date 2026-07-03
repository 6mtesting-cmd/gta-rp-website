// Server-safe (no client APIs) maintenance UI, rendered both by the standalone
// /maintenance route and by the root layout when maintenance mode blocks a
// non-admin visitor. Dark theme, centered.

import { SiteLogo } from "@/components/SiteLogo";

type MaintenanceScreenProps = {
  siteName: string;
  discordInvite: string;
};

export function MaintenanceScreen({
  siteName,
  discordInvite,
}: MaintenanceScreenProps) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center sm:p-10">
        <div className="mx-auto flex justify-center">
          <SiteLogo siteName={siteName} size={80} className="h-20 w-20 object-contain" />
        </div>
        <p className="mt-4 text-sm font-medium uppercase tracking-wider text-violet-400">
          {siteName}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          We&apos;ll be right back
        </h1>
        <p className="mt-4 text-zinc-400">
          The site is down for scheduled maintenance. We&apos;re making things
          better and will be back online shortly. Thanks for your patience.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <a
            href={discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5 fill-current"
            >
              <path d="M20.317 4.369A19.791 19.791 0 0 0 16.885 3.2a13.237 13.237 0 0 0-.635 1.315 18.027 18.027 0 0 0-5.487 0 12.64 12.64 0 0 0-.635-1.315A19.736 19.736 0 0 0 3.677 4.37C1.453 7.885.863 11.337 1.088 14.731c2.063 1.524 4.062 2.451 6.013 3.061a14.978 14.978 0 0 0 1.285-2.081 12.878 12.878 0 0 1-2.032-.974c.172-.125.34-.256.502-.392 3.907 1.823 8.135 1.823 11.998 0 .163.136.33.267.502.392a12.877 12.877 0 0 1-2.031.974 14.978 14.978 0 0 0 1.285 2.081c1.951-.61 3.95-1.537 6.013-3.061.276-3.912-.474-7.327-2.223-10.362ZM8.02 13.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.956 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.419 0 1.334-.946 2.419-2.157 2.419Z" />
            </svg>
            Join our Discord
          </a>

          <a
            href="/api/auth/discord?returnTo=/admin/settings"
            className="text-sm text-violet-300 transition hover:text-violet-200"
          >
            Admin? Sign in to manage the site
          </a>
        </div>
      </div>
    </div>
  );
}
