import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata = {
  title: "Privacy Policy",
  description:
    "How we collect, use, and protect the limited data needed to run our community.",
};

export default function PrivacyPage() {
  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        description="We keep data collection to a minimum and only use what we need to run the community."
      />

      <div className="mt-10 grid gap-6">
        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Overview</h2>
          <p className="mt-3 text-zinc-400">
            This Privacy Policy explains what information we collect when you use
            our website, how we use it, and the choices you have. By using the
            site, you agree to the practices described here.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            Information we collect
          </h2>
          <p className="mt-3 text-zinc-400">
            When you sign in with Discord, we receive a limited set of
            information from your Discord account, which may include:
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-zinc-400">
            <li>Your Discord ID (a unique identifier for your account).</li>
            <li>Your Discord username and display name.</li>
            <li>Your Discord avatar image.</li>
            <li>
              The roles you hold in our Discord server, used to determine your
              access.
            </li>
          </ul>
          <p className="mt-4 text-zinc-400">
            We may also store information you choose to provide, such as
            application submissions, along with basic technical data needed to
            keep the site secure and running.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            How we use your information
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-zinc-400">
            <li>To authenticate you and keep you signed in.</li>
            <li>
              To display your profile and show your roles and access within the
              community.
            </li>
            <li>To process and review submissions you send to us.</li>
            <li>
              To operate, maintain, and improve the website and community.
            </li>
            <li>To enforce our rules and keep the community safe.</li>
          </ul>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            How we share information
          </h2>
          <p className="mt-3 text-zinc-400">
            We do not sell your personal information. Information is only
            accessible to the team members who need it to run the community, and
            to the service providers that help us host and operate the site.
            Some details, such as your username and avatar, may be visible to
            other members where that is part of the community experience.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Data retention</h2>
          <p className="mt-3 text-zinc-400">
            We keep your information for as long as your account is active or as
            needed to provide our services. When information is no longer needed,
            we take reasonable steps to remove or anonymize it. You can request
            removal of your data as described below.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Your choices</h2>
          <p className="mt-3 text-zinc-400">
            You can stop sharing data with us at any time by leaving the
            community and signing out. If you would like us to remove your stored
            information, contact us and we will handle your request in line with
            applicable rules and law.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            Changes to this policy
          </h2>
          <p className="mt-3 text-zinc-400">
            We may update this Privacy Policy from time to time. When we do, we
            will revise the date below. Continued use of the site after changes
            take effect means you accept the updated policy.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">Contact</h2>
          <p className="mt-3 text-zinc-400">
            If you have questions about this policy or your data, reach out
            through our Discord or the contact page on this site.
          </p>
        </ContentCard>

        <p className="text-sm text-zinc-500">Last updated: May 31, 2026</p>
      </div>
    </PageContainer>
  );
}
