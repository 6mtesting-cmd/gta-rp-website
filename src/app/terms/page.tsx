import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata = {
  title: "Terms of Service",
  description:
    "The terms that govern your use of our community website and services.",
};

export default function TermsPage() {
  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Legal"
        title="Terms of Service"
        description="Please read these terms carefully. By using our website and community, you agree to them."
      />

      <div className="mt-10 grid gap-6">
        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            1. Acceptance of terms
          </h2>
          <p className="mt-3 text-zinc-400">
            By accessing or using this website and our community services, you
            agree to be bound by these Terms of Service. If you do not agree
            with any part of these terms, please do not use the website or
            participate in the community.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">2. Eligibility</h2>
          <p className="mt-3 text-zinc-400">
            You must meet any minimum age requirement set by our community and
            by the platforms we use. By using our services you confirm that the
            information you provide is accurate and that you are permitted to
            take part.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            3. Accounts and access
          </h2>
          <p className="mt-3 text-zinc-400">
            Access to certain features relies on signing in with a third-party
            account such as Discord. You are responsible for keeping your
            account secure and for all activity that takes place under it. We
            may suspend or revoke access at our discretion, including where
            these terms are not followed.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            4. Acceptable use and conduct
          </h2>
          <p className="mt-3 text-zinc-400">
            You agree to use the website and community respectfully and in good
            faith. In particular, you agree not to:
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-zinc-400">
            <li>
              Harass, threaten, or discriminate against other members or staff.
            </li>
            <li>
              Post unlawful, hateful, or sexually explicit content, or content
              that is otherwise harmful.
            </li>
            <li>
              Attempt to disrupt, exploit, or gain unauthorized access to the
              website or our systems.
            </li>
            <li>
              Impersonate others or misrepresent your affiliation with the
              community or its team.
            </li>
            <li>
              Use automated tools to access the site in a way that places undue
              load on our services.
            </li>
          </ul>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            5. Content and submissions
          </h2>
          <p className="mt-3 text-zinc-400">
            Any content you submit, including applications and messages, must be
            truthful and your own. You are responsible for what you submit, and
            we may review, moderate, or remove content that breaks these terms
            or our community rules.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            6. Disclaimer and limitation of liability
          </h2>
          <p className="mt-3 text-zinc-400">
            The website and community are provided on an &quot;as is&quot; and
            &quot;as available&quot; basis without warranties of any kind. To
            the fullest extent permitted by law, we are not liable for any
            damages arising from your use of, or inability to use, the website
            or community.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">
            7. Changes to these terms
          </h2>
          <p className="mt-3 text-zinc-400">
            We may update these terms from time to time. When we do, we will
            update the date below. Continued use of the website after changes
            take effect means you accept the revised terms.
          </p>
        </ContentCard>

        <ContentCard>
          <h2 className="text-xl font-semibold text-white">8. Contact</h2>
          <p className="mt-3 text-zinc-400">
            If you have questions about these terms, please reach out to us
            through our Discord or the contact page on this site.
          </p>
        </ContentCard>

        <p className="text-sm text-zinc-500">Last updated: May 31, 2026</p>
      </div>
    </PageContainer>
  );
}
