import Link from "next/link";
import { Suspense } from "react";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PoliceRoster } from "@/components/roster/PoliceRoster";
import { RosterTabs } from "@/components/roster/RosterTabs";
import { StaffRoster } from "@/components/roster/StaffRoster";

export const revalidate = 300;

type RosterPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

function RosterLoading() {
  return (
    <p className="mt-10 text-sm text-zinc-500">Loading roster...</p>
  );
}

export default async function RosterPage({ searchParams }: RosterPageProps) {
  const params = await searchParams;
  const activeTab = params.tab === "police" ? "police" : "staff";

  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="border-b border-white/10 bg-white/[0.02]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <Link
              href="/"
              className="text-sm text-zinc-500 transition hover:text-zinc-300"
            >
              ← Back to home
            </Link>
            <h1 className="mt-4 text-4xl font-bold text-white">Rosters</h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              View our staff team and police department, synced from Discord.
            </p>
            <div className="mt-8">
              <Suspense fallback={<div className="h-11" />}>
                <RosterTabs activeTab={activeTab} />
              </Suspense>
            </div>
          </div>
        </section>

        <section className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <Suspense fallback={<RosterLoading />}>
              {activeTab === "police" ? <PoliceRoster /> : <StaffRoster />}
            </Suspense>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
