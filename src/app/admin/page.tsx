import Link from "next/link";

import { AdminRosterManager } from "@/components/admin/AdminRosterManager";
import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { getViewerContextFromCookies } from "@/lib/permissions";
import { listRosterSummaries } from "@/lib/roster-page-data";

export default async function AdminPage() {
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Admin"
          title="Admin portal"
          description="Sign in with Discord to manage rosters."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              You need to sign in with an admin Discord account to manage
              rosters.
            </p>
            <a
              href="/api/auth/discord?returnTo=/admin"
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
        </div>
      </PageContainer>
    );
  }

  if (!ctx.isAdmin) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Admin" title="Admin portal" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">You don&apos;t have admin access.</p>
            <p className="mt-2 text-sm text-zinc-400">
              If you believe this is a mistake, ask a webmaster to review your
              Discord roles.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block text-sm text-violet-300 hover:text-violet-200"
            >
              Back to home
            </Link>
          </ContentCard>
        </div>
      </PageContainer>
    );
  }

  const rosters = await listRosterSummaries();

  const allTools = [
    {
      href: "/admin/webhooks",
      title: "Webhooks",
      description: "Post community events to Discord channels.",
      scope: "webhooks.manage",
    },
    {
      href: "/admin/permissions",
      title: "Permissions",
      description: "Grant or revoke role permissions.",
      scope: "permissions.manage",
    },
    {
      href: "/admin/errors",
      title: "Error logs",
      description: "View and resolve system errors.",
      scope: "errors.view",
    },
    {
      href: "/admin/analytics",
      title: "Analytics",
      description: "Community metrics and activity.",
      scope: "analytics.view",
    },
    {
      href: "/admin/settings",
      title: "Settings",
      description: "Branding, announcements, maintenance mode.",
      scope: "settings.manage",
    },
    {
      href: "/admin/events",
      title: "Events",
      description: "Add, edit, and remove community events.",
      scope: "settings.manage",
    },
    {
      href: "/admin/gallery",
      title: "Gallery",
      description: "Upload screenshots and media for the public gallery.",
      scope: "settings.manage",
    },
    {
      href: "/admin/updates",
      title: "Updates",
      description: "Publish community news and milestones.",
      scope: "settings.manage",
    },
    {
      href: "/admin/listings",
      title: "Listings",
      description: "Manage real estate and business availability.",
      scope: "settings.manage",
    },
    {
      href: "/reviewboard/manage",
      title: "Manage applications",
      description: "Create and edit application types.",
      scope: "applications.manage",
    },
  ];
  const tools = allTools.filter((tool) => ctx.scopes.includes(tool.scope));

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Admin"
        title="Admin"
        description="Manage the community."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((tool) => (
          <Link key={tool.href} href={tool.href} className="group block">
            <ContentCard className="h-full transition group-hover:border-white/25">
              <h2 className="text-base font-semibold text-white group-hover:text-violet-200">
                {tool.title}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">{tool.description}</p>
            </ContentCard>
          </Link>
        ))}
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-white">Rosters</h2>
        <AdminRosterManager
          rosters={rosters}
          canDelete={ctx.scopes.includes("rosters.manage")}
        />
      </div>
    </PageContainer>
  );
}
