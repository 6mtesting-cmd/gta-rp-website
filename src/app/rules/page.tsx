import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { RULE_SECTIONS, RULES_ENFORCEMENT } from "@/lib/site-rules";

export const metadata = {
  title: "Rules",
  description:
    "Official roleplay rules for our GTA 6 community — standards for fair, immersive, and realistic roleplay.",
};

export default function RulesPage() {
  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Community"
        title="Official roleplay rules"
        description="Everyone is expected to read and follow these rules. They keep roleplay fair, immersive, and enjoyable for the whole community."
      />

      <div className="mt-10 grid gap-4">
        {RULE_SECTIONS.map((section, index) => (
          <ContentCard key={section.title} className="p-0 sm:p-0">
            <details className="group" open={index === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 sm:p-8">
                <h2 className="text-base font-medium text-white">
                  <span className="mr-2 text-violet-400">{index + 1}.</span>
                  {section.title}
                </h2>
                <span
                  aria-hidden="true"
                  className="text-xl text-zinc-500 transition group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <ul className="list-disc space-y-2 px-6 pb-6 pl-10 text-sm text-zinc-400 sm:px-8 sm:pb-8 sm:pl-12">
                {section.rules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </details>
          </ContentCard>
        ))}
      </div>

      <ContentCard className="mt-6">
        <p className="text-sm leading-relaxed text-zinc-300">{RULES_ENFORCEMENT}</p>
        <p className="mt-4 text-sm text-zinc-500">— Server Management Team</p>
      </ContentCard>
    </PageContainer>
  );
}
