import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { getSiteSettings } from "@/lib/settings-store";

export const metadata = {
  title: "Contact",
  description:
    "Ways to reach our community team, from Discord to general support guidance.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await getSiteSettings();

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Contact"
        title="Get in touch"
        description="The best way to reach us is on Discord, where the whole community lives."
      />

      <div className="mt-10 grid gap-6">
        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Discord</h2>
          <p className="mt-3 text-zinc-400">
            Our Discord server is the heart of the community and the fastest way
            to get help. Join us for announcements, support, and to connect with
            other members and the team.
          </p>
          <a
            href={settings.discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center justify-center gap-3 rounded-xl bg-[#5865F2] px-5 py-3 font-medium text-white transition hover:bg-[#4752C4]"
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
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Support &amp; help</h2>
          <p className="mt-3 text-zinc-400">
            Need a hand with something specific? Once you&apos;re in the Discord,
            head to the support or help channels and open a ticket if one is
            available. Share as much detail as you can so the team can help you
            quickly.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            Reports &amp; feedback
          </h2>
          <p className="mt-3 text-zinc-400">
            To report a rule break, please use the reporting channels in Discord
            and include any relevant details or evidence. For suggestions and
            feedback, the community channels are always open — we read
            everything that comes in.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Business inquiries</h2>
          <p className="mt-3 text-zinc-400">
            For partnerships or other business matters, reach out to an
            administrator directly through Discord and we&apos;ll point you to
            the right person.
          </p>
        </ContentCard>
      </div>
    </PageContainer>
  );
}
