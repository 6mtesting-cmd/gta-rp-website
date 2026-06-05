import Link from "next/link";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageSection } from "@/components/layout/PageSection";
import { StaffPreview } from "@/components/StaffPreview";
import { getSiteSettings } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const settings = await getSiteSettings();

  // #region agent log
  fetch("http://127.0.0.1:7906/ingest/a78aa666-a0fd-4d85-bec6-073d6c357a0c", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "b94101",
    },
    body: JSON.stringify({
      sessionId: "b94101",
      location: "page.tsx:Home",
      message: "homepage tagline render",
      data: {
        tagline: settings.tagline,
        hasCapitalR: /Roleplay/.test(settings.tagline),
      },
      timestamp: Date.now(),
      hypothesisId: "H1-H2",
      runId: "post-fix",
    }),
  }).catch(() => {});
  // #endregion

  return (
    <>
      <section className="relative overflow-hidden bg-background">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.18),_transparent_50%)]" />
        <div className="pointer-events-none absolute -right-24 top-20 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />

        <PageContainer className="relative py-20 sm:py-28">
          <p className="mb-4 inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-violet-300">
            GTA 6 Roleplay
          </p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Welcome to{" "}
            <span className="text-fuchsia-400">{settings.siteName}</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
            {settings.tagline} Join our community, build your story, and help
            us shape the server. Staff applications are now open.
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/apply/staff"
              className="btn-glow-primary inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-base font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500"
            >
              Apply for Staff
            </Link>
            <a
              href={settings.discordInvite}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glow-discord inline-flex items-center justify-center rounded-xl border border-border bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition hover:border-[#5865F2]/40 hover:bg-white/10"
            >
              Join Discord
            </a>
          </div>
        </PageContainer>
      </section>

      <PageSection>
        <PageContainer>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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
                Connect with players, build factions, and help us launch strong
                before GTA 6 drops.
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

      <StaffPreview />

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
