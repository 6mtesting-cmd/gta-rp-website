import type {
  CourtChargeSeverity,
  CreateCourtCaseInput,
} from "./court-types";

const SEVERITIES = new Set<CourtChargeSeverity>([
  "infraction",
  "misdemeanor",
  "felony",
]);

export function validateCreateCaseInput(
  body: unknown,
): { ok: true; value: CreateCourtCaseInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request body." };
  }

  const raw = body as Record<string, unknown>;
  const caseNumber =
    typeof raw.caseNumber === "string" ? raw.caseNumber.trim() : "";
  const characterName =
    typeof raw.characterName === "string" ? raw.characterName.trim() : "";
  const arrestedAt =
    typeof raw.arrestedAt === "string" ? raw.arrestedAt.trim() : "";

  if (!caseNumber) return { ok: false, error: "Case number is required." };
  if (!characterName) return { ok: false, error: "Character name is required." };
  if (!arrestedAt || Number.isNaN(Date.parse(arrestedAt))) {
    return { ok: false, error: "Valid arrest date is required." };
  }

  if (!Array.isArray(raw.charges) || raw.charges.length === 0) {
    return { ok: false, error: "At least one charge is required." };
  }

  const charges: CreateCourtCaseInput["charges"] = [];
  for (const item of raw.charges) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Each charge must be an object." };
    }
    const charge = item as Record<string, unknown>;
    const chargeName =
      typeof charge.chargeName === "string" ? charge.chargeName.trim() : "";
    if (!chargeName) {
      return { ok: false, error: "Each charge needs a name." };
    }
    const severity =
      typeof charge.severity === "string" ? charge.severity.trim() : "misdemeanor";
    if (!SEVERITIES.has(severity as CourtChargeSeverity)) {
      return { ok: false, error: `Invalid severity: ${severity}` };
    }
    charges.push({
      chargeName,
      chargeCode:
        typeof charge.chargeCode === "string" ? charge.chargeCode.trim() : null,
      severity: severity as CourtChargeSeverity,
    });
  }

  return {
    ok: true,
    value: {
      caseNumber,
      characterName,
      discordId:
        typeof raw.discordId === "string" ? raw.discordId.trim() || null : null,
      arrestedAt: new Date(arrestedAt).toISOString(),
      arrestingOfficer:
        typeof raw.arrestingOfficer === "string"
          ? raw.arrestingOfficer.trim() || null
          : null,
      agency: typeof raw.agency === "string" ? raw.agency.trim() || null : null,
      location:
        typeof raw.location === "string" ? raw.location.trim() || null : null,
      narrative:
        typeof raw.narrative === "string" ? raw.narrative.trim() || null : null,
      charges,
    },
  };
}

export function validateAppealReason(
  body: unknown,
): { ok: true; reason: string; caseId: number } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request body." };
  }
  const raw = body as Record<string, unknown>;
  const caseId = Number(raw.caseId);
  const reason = typeof raw.reason === "string" ? raw.reason.trim() : "";

  if (!Number.isInteger(caseId) || caseId <= 0) {
    return { ok: false, error: "Valid case ID is required." };
  }
  if (reason.length < 20) {
    return { ok: false, error: "Appeal reason must be at least 20 characters." };
  }

  return { ok: true, reason, caseId };
}
