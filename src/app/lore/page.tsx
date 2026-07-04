import Link from "next/link";

import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { LORE_SECTIONS } from "@/lib/community-lore";

export const metadata = {
  title: "World & Lore",
  description:
    "Learn about the Leonida State setting, tone, departments, and the stories we encourage.",
};

export default function LorePage() {
  return (
    <PageContainer>
      <PageHeader
        eyebrow="World"
        title="Leonida State"
        description="The setting, tone, and stories we're building together before launch."
      />

      <div className="mt-10 grid gap-6">
        {LORE_SECTIONS.map((section) => (
          <ContentCard key={section.title}>
            <h2 className="text-xl font-semibold text-white">{section.title}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-sm leading-relaxed text-zinc-400">
                {paragraph}
              </p>
            ))}
            {section.links && section.links.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-3">
                {section.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex rounded-xl border border-border bg-white/[0.04] px-4 py-2 text-sm font-medium text-violet-300 transition hover:border-violet-500/40 hover:bg-white/[0.06] hover:text-violet-200"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </ContentCard>
        ))}
      </div>
    </PageContainer>
  );
}
