import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { isCourtDevEnabled } from "@/lib/court-dev-guard";
import { getViewerContextFromCookies } from "@/lib/permissions";

export default async function StaffPortalPage() {
  const ctx = await getViewerContextFromCookies();

  if (!ctx) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Staff"
          title="Staff portal"
          description="Sign in with Discord to access staff tools."
        />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-400">
              Use the Discord account that has staff permissions in the server.
            </p>
            <a
              href="/api/auth/discord?returnTo=/staff"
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

  if (!ctx.isStaff) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Staff" title="Staff portal" />
        <div className="mt-10 max-w-md">
          <ContentCard>
            <p className="text-sm text-zinc-300">
              You don&apos;t have staff access.
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              If you believe this is a mistake, ask an admin to review your
              Discord roles, then sign out and back in.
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

  const links = [
    {
      href: "/roster",
      title: "Rosters",
      description: "View and edit community rosters.",
    },
    ...(ctx.scopes.includes("applications.review")
      ? [
          {
            href: "/reviewboard",
            title: "Review queue",
            description: "Review submitted applications.",
          },
        ]
      : []),
    ...(ctx.scopes.includes("applications.manage")
      ? [
          {
            href: "/reviewboard/manage",
            title: "Manage applications",
            description: "Create and edit application types.",
          },
        ]
      : []),
    ...(isCourtDevEnabled() &&
    (ctx.scopes.includes("court.review") || ctx.scopes.includes("court.manage"))
      ? [
          {
            href: "/court/review",
            title: "Court panel",
            description: "Review appeals and manage public arrest records.",
          },
        ]
      : []),
    ...(ctx.isAdmin
      ? [
          {
            href: "/admin",
            title: "Admin",
            description: "Rosters, applications, users, errors, and more.",
          },
        ]
      : []),
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Staff"
        title="Staff portal"
        description="Quick access to staff tools."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="group block">
            <ContentCard className="h-full transition group-hover:border-white/25">
              <h2 className="text-lg font-semibold text-white group-hover:text-violet-200">
                {link.title}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">{link.description}</p>
            </ContentCard>
          </Link>
        ))}
      </div>
    </PageContainer>
  );
}
