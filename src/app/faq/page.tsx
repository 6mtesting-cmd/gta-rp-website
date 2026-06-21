import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about joining, applications, roles, and reaching our team.",
};

type FaqItem = {
  question: string;
  answer: React.ReactNode;
};

const faqs: FaqItem[] = [
  {
    question: "How do I join the community?",
    answer:
      "Start by joining our Discord server, then read through the rules and getting-started channels. Once you're set up, you can connect and start playing right away.",
  },
  {
    question: "Do I need to apply to play?",
    answer:
      "Most of the community is open to everyone after you join the Discord and review the rules. Some groups, teams, and roles do require a separate application — those are clearly marked when available.",
  },
  {
    question: "How do applications work?",
    answer:
      "When applications are open, you'll find them on the site. Fill out the form honestly and completely, then submit. Our team reviews each submission and you'll be notified of the outcome. You can check the status of anything you've submitted from your account.",
  },
  {
    question: "How do roles work?",
    answer:
      "Roles are tied to your Discord account and reflect what you have access to in the community. They update automatically based on your standing and any groups you join. If something looks off, sign out and back in to refresh your roles.",
  },
  {
    question: "How do I contact the staff team?",
    answer:
      "The fastest way is through our Discord — use the support or help channels, or open a ticket if one is available. You can also reach us through the contact page on this site.",
  },
  {
    question: "What are the rules?",
    answer: (
      <>
        Our official roleplay rules are on the{" "}
        <Link href="/rules" className="text-violet-300 hover:text-violet-200">
          Rules page
        </Link>{" "}
        — covering NVL, RDM, metagaming, NLR, and more. Read them before you
        play. Breaking the rules can lead to warnings, bans, or removal from
        the community.
      </>
    ),
  },
  {
    question: "I found a bug or have a suggestion. What should I do?",
    answer:
      "We love feedback. Share bugs and ideas in the appropriate Discord channels so the team can take a look. Clear details and steps to reproduce help us act faster.",
  },
  {
    question: "Is there a cost to join?",
    answer:
      "Joining and playing is free. Any optional perks or supporter benefits are entirely voluntary and never required to take part in the community.",
  },
];

export default function FaqPage() {
  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Support"
        title="Frequently asked questions"
        description="Quick answers to the things people ask most. Still stuck? Reach out on Discord."
      />

      <div className="mt-10 grid gap-4">
        {faqs.map((faq) => (
          <ContentCard key={faq.question} className="p-0 sm:p-0">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 sm:p-8">
                <h2 className="text-base font-medium text-white">
                  {faq.question}
                </h2>
                <span
                  aria-hidden="true"
                  className="text-xl text-zinc-500 transition group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="px-6 pb-6 text-sm text-zinc-400 sm:px-8 sm:pb-8">
                {faq.answer}
              </p>
            </details>
          </ContentCard>
        ))}
      </div>
    </PageContainer>
  );
}
