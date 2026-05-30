import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { StaffPreview } from "@/components/StaffPreview";
import { siteConfig } from "@/lib/site-config";

export const revalidate = 300;

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.18),_transparent_50%)]" />
          <div className="pointer-events-none absolute -right-24 top-20 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />

          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <p className="mb-4 inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-violet-300">
              GTA 6 Roleplay
            </p>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Welcome to{" "}
              <span className="text-fuchsia-400">{siteConfig.name}</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
              {siteConfig.tagline} Join our community, build your story, and help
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
                href={siteConfig.discordInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glow-discord inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition hover:border-[#5865F2]/40 hover:bg-white/10"
              >
                Join Discord
              </a>
            </div>
          </div>
        </section>

        <section className="border-t border-white/10 bg-white/[0.02]">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-lg font-semibold text-white">Semi-serious RP</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Immersive roleplay with structure and rules, but room for fun
                moments. An active staff team keeps the city fair for everyone.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-lg font-semibold text-white">Growing community</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Connect with players, build factions, and help us launch strong
                before GTA 6 drops.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-lg font-semibold text-white">Staff opportunities</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                We&apos;re building our team early. Apply now if you have
                experience and want to help run the server.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-lg font-semibold text-white">Police roleplay</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Run patrols, respond to calls, and build a real department story.
                Structured training, rank progression, and semi-serious law
                enforcement RP for players who want to protect the city.
              </p>
            </div>
          </div>
        </section>

        <StaffPreview />

        <section className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-xl font-semibold text-white">Staff review</h2>
              <p className="mt-2 max-w-xl text-sm text-zinc-400">
                Reviewers with the right Discord roles can sign in to manage
                moderator applications.
              </p>
            </div>
            <Link
              href="/staff/review"
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Staff Review
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
