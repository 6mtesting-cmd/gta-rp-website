import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getViewerContextFromCookies } from "@/lib/permissions";

type NavLink = {
  href: string;
  label: string;
  // When set, the link only shows if the viewer holds this scope.
  scope?: string;
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getViewerContextFromCookies();

  const hasAnyAdminAccess = Boolean(ctx?.isAdmin || ctx?.isWebmaster);

  const candidates: NavLink[] = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/webhooks", label: "Webhooks", scope: "webhooks.manage" },
    { href: "/admin/errors", label: "Errors", scope: "errors.view" },
    { href: "/admin/analytics", label: "Analytics", scope: "analytics.view" },
    { href: "/admin/permissions", label: "Permissions", scope: "permissions.manage" },
    { href: "/admin/settings", label: "Settings", scope: "settings.manage" },
    { href: "/admin/updates", label: "Updates", scope: "settings.manage" },
    { href: "/admin/gallery", label: "Gallery", scope: "settings.manage" },
    { href: "/roster/edit", label: "Rosters", scope: "rosters.manage" },
  ];

  const links = candidates
    .filter((link) => {
      // Overview has no scope: show whenever the viewer has any admin access.
      if (!link.scope) return hasAnyAdminAccess;
      // scopes already resolve webmaster -> all, so a plain includes() is enough.
      return ctx?.scopes.includes(link.scope) ?? false;
    })
    .map(({ href, label }) => ({ href, label }));

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:gap-8">
      <AdminSidebar links={links} />
      <main className="min-w-0 flex-1">
        <Breadcrumbs />
        {children}
      </main>
    </div>
  );
}
