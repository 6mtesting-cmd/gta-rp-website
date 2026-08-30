import Link from "next/link";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageSection } from "@/components/layout/PageSection";
import { CommunitySnapshot } from "@/components/home/CommunitySnapshot";
import { FeaturedMembersSection } from "@/components/home/FeaturedMembersSection";
import { HomeGalleryStrip } from "@/components/home/HomeGalleryStrip";
import { HomeLatestUpdates } from "@/components/home/HomeLatestUpdates";
import { UpcomingEventsStrip } from "@/components/home/UpcomingEventsStrip";
import { StaffPreview } from "@/components/StaffPreview";
import { listUpcomingEvents } from "@/lib/community-events";
import { loadFeaturedMembers } from "@/lib/featured-members";
import { listGalleryImages } from "@/lib/gallery-store";
import { isOnline } from "@/lib/online";
import { listOpenTypes } from "@/lib/application-store";
import { isStaffRole } from "@/lib/roles";
import { getSiteSettings } from "@/lib/settings-store";
import { listRecentSiteUpdates } from "@/lib/site-updates-merged";
import { listMembers } from "@/lib/staff-users";
import type { ApplicationType } from "@/lib/application-types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const settings = await getSiteSettings();
  const [members, recentUpdates, upcomingEvents, featuredMembers, galleryImages, openTypes] =
    await Promise.all([
      listMembers(),
      listRecentSiteUpdates(3),
      listUpcomingEvents(2),
      loadFeaturedMembers(settings.featuredMemberIds, 3),
      listGalleryImages(),
      listOpenTypes().catch((): ApplicationType[] => []),
    ]);

  const onlineCount = members.filter((member) =>
    isOnline(member.lastActive),
  ).length;
  const staffCount = members.filter((member) => isStaffRole(member.role)).length;

  const applyHref =
    openTypes.length === 1
      ? `/applications/${openTypes[0].slug}`
      : "/applications";
  const applyLabel =
    openTypes.length === 1
      ? `Apply for ${openTypes[0].name}`
      : openTypes.length > 1
        ? "View applications"
        : null;
  const staffOnlyOpen =
    openTypes.length > 0 &&
    openTypes.every((type) =>
      `${type.slug} ${type.name} ${type.category ?? ""}`
        .toLowerCase()
        .includes("staff"),
    );
  const applyStatusCopy =
    openTypes.length === 0
      ? "Join Discord to get started."
      : staffOnlyOpen
        ? "Staff applications are open."
        : "Applications are open.";
  const heroCopy = `${settings.tagline} Join our community, build your story, and help us shape the server. ${applyStatusCopy}`;

  return (
    <>
      <section className="relative overflow-hidden bg-background">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.18),_transparent_50%)]" />
        <div className="pointer-events-none absolute -right-24 top-20 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />

        <PageContainer className="relative py-14 sm:py-20 lg:py-28">
          <p className="mb-4 inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-violet-300">
            Leonida State Roleplay
          </p>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Welcome to{" "}
            <span className="text-fuchsia-400">{settings.siteName}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:mt-6 sm:text-lg">
            {heroCopy}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:gap-4">
            {applyLabel ? (
              <Link
                href={applyHref}
                className="btn-glow-primary inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-base font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500"
              >
                {applyLabel}
              </Link>
            ) : null}
            <a
              href={settings.discordInvite}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glow-discord inline-flex items-center justify-center rounded-xl border border-border bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition hover:border-[#5865F2]/40 hover:bg-white/10"
            >
              Join Discord
            </a>
            <Link
              href="/rules"
              className="inline-flex items-center justify-center rounded-xl border border-border bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
            >
              Read the rules
            </Link>
            <Link
              href="/updates"
              className="inline-flex items-center justify-center rounded-xl border border-border bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
            >
              Latest news
            </Link>
          </div>
        </PageContainer>
      </section>

      <PageSection>
        <PageContainer>
          <CommunitySnapshot
            memberCount={members.length}
            onlineCount={onlineCount}
            staffCount={staffCount}
          />
        </PageContainer>
      </PageSection>

      <PageSection>
        <PageContainer>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-lg font-semibold text-white">Serious RP</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Immersive roleplay with structure and rules, but room for fun
                moments. An active staff team keeps the city fair for everyone.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-lg font-semibold text-white">Growing community</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Connect with players, build factions, and help us launch Leonida
                State strong.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-lg font-semibold text-white">Staff opportunities</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                We&apos;re building our team early. Apply now if you have
                experience and want to help run the server.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="text-lg font-semibold text-white">Police roleplay</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Run patrols, respond to calls, and build a real department story.
                Structured training, rank progression, and serious law
                enforcement RP for players who want to protect the city.
              </p>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      <PageSection>
        <PageContainer>
          <UpcomingEventsStrip events={upcomingEvents} />
        </PageContainer>
      </PageSection>

      <PageSection>
        <PageContainer>
          <HomeLatestUpdates updates={recentUpdates} />
        </PageContainer>
      </PageSection>

      {galleryImages.length > 0 ? (
        <PageSection>
          <PageContainer>
            <HomeGalleryStrip images={galleryImages} />
          </PageContainer>
        </PageSection>
      ) : null}

      <StaffPreview />

      <PageSection>
        <PageContainer>
          <FeaturedMembersSection members={featuredMembers} />
        </PageContainer>
      </PageSection>

      <PageSection>
        <PageContainer className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-white">Staff portal</h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Staff with the right Discord roles can sign in to review
              applications and manage the community.
            </p>
          </div>
          <Link
            href="/staff"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-border bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Staff Portal
          </Link>
        </PageContainer>
      </PageSection>
    </>
  );
}
