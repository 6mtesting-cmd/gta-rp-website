import type { Metadata } from "next";
import { ContentCard } from "@/components/layout/ContentCard";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { StaffApplicationForm } from "@/components/StaffApplicationForm";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Staff Application | ${siteConfig.name}`,
  description: `Apply to join the staff team at ${siteConfig.name}.`,
};

export default function StaffApplyPage() {
  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Staff recruitment"
        title="Apply for Moderator"
        description="We are currently accepting Moderator applications only. Fill out the form below honestly and thoroughly — we'll contact you on Discord if we'd like to move forward."
      />

      <ContentCard className="mt-10">
        <StaffApplicationForm />
      </ContentCard>
    </PageContainer>
  );
}
