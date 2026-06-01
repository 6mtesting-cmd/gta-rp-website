import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getViewerContextFromCookies } from "@/lib/permissions";

type NavLink = {
  href: string;
  label: string;
  // When set, the link only shows if the viewer holds this scope.
  scope?: string;
};

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getViewerContextFromCookies();

  const hasStaffAccess = Boolean(
    ctx?.isStaff || ctx?.isAdmin || ctx?.isWebmaster,
  );

  const candidates: NavLink[] = [
    { href: "/staff", label: "Staff Home" },
    { href: "/reviewboard", label: "Review Queue", scope: "applications.review" },
  ];

  const links = candidates
    .filter((link) => {
      // Staff Home has no scope: show whenever the viewer has staff access.
      if (!link.scope) return hasStaffAccess;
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
