export type CourtCaseStatus =
  | "active"
  | "sealed"
  | "expunged"
  | "appeal_pending"
  | "appeal_granted";

export type CourtCaseVisibility = "public" | "sealed";

export type CourtChargeStatus = "active" | "expunged";

export type CourtChargeSeverity = "infraction" | "misdemeanor" | "felony";

export type CourtAppealStatus = "pending" | "granted" | "denied";

export type CourtCharge = {
  id: number;
  caseId: number;
  chargeName: string;
  chargeCode: string | null;
  severity: CourtChargeSeverity;
  status: CourtChargeStatus;
  expungedAt: string | null;
  expungedBy: number | null;
  createdAt: string;
};

export type CourtCase = {
  id: number;
  caseNumber: string;
  characterName: string;
  discordId: string | null;
  arrestedAt: string;
  arrestingOfficer: string | null;
  agency: string | null;
  location: string | null;
  narrative: string | null;
  status: CourtCaseStatus;
  visibility: CourtCaseVisibility;
  createdBy: number | null;
  createdAt: string;
  updatedAt: string;
  charges?: CourtCharge[];
};

export type CourtAppeal = {
  id: number;
  caseId: number;
  filedBy: number;
  reason: string;
  status: CourtAppealStatus;
  reviewedBy: number | null;
  reviewedAt: string | null;
  reviewerNotes: string | null;
  filedAt: string;
  case?: CourtCase;
  filerName?: string;
};

export type CourtRecordSearchResult = CourtCase & {
  charges: CourtCharge[];
};

export type CreateCourtCaseInput = {
  caseNumber: string;
  characterName: string;
  discordId?: string | null;
  arrestedAt: string;
  arrestingOfficer?: string | null;
  agency?: string | null;
  location?: string | null;
  narrative?: string | null;
  charges: Array<{
    chargeName: string;
    chargeCode?: string | null;
    severity?: CourtChargeSeverity;
  }>;
};

export const APPEAL_WAIT_MS = 30 * 24 * 60 * 60 * 1000;

export function isAppealEligible(arrestedAt: string, now = Date.now()): boolean {
  return now - new Date(arrestedAt).getTime() >= APPEAL_WAIT_MS;
}

export function daysUntilAppealEligible(arrestedAt: string, now = Date.now()): number {
  const remaining = APPEAL_WAIT_MS - (now - new Date(arrestedAt).getTime());
  if (remaining <= 0) return 0;
  return Math.ceil(remaining / (24 * 60 * 60 * 1000));
}
