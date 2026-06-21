import { PageHeader } from "@/components/layout/PageHeader";
import { CourtRecordSearch } from "@/components/court/CourtRecordSearch";
import { assertCourtDevPage } from "@/lib/court-dev-guard";

export const dynamic = "force-dynamic";

export default function CourtRecordsPage() {
  assertCourtDevPage();

  return (
    <>
      <PageHeader
        eyebrow="Court"
        title="Public records"
        description="Search arrest records by character name. Sealed and expunged cases are hidden."
      />
      <CourtRecordSearch />
    </>
  );
}
