import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { StaffApplicationForm } from "@/components/StaffApplicationForm";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Staff Application | ${siteConfig.name}`,
  description: `Apply to join the staff team at ${siteConfig.name}.`,
};

export default function StaffApplyPage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-10">
            <p className="text-sm font-medium uppercase tracking-wider text-violet-400">
              Staff recruitment
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Apply for Moderator
            </h1>
            <p className="mt-3 text-zinc-400">
              We are currently accepting Moderator applications only. Fill out
              the form below honestly and thoroughly — we&apos;ll contact you on
              Discord if we&apos;d like to move forward.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
            <StaffApplicationForm />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
