import { getSupabase } from "./supabase";
import {
  type CourtAppeal,
  type CourtAppealStatus,
  type CourtCase,
  type CourtCaseStatus,
  type CourtCharge,
  type CourtRecordSearchResult,
  type CreateCourtCaseInput,
} from "./court-types";

type CourtCaseRow = {
  id: number;
  case_number: string;
  character_name: string;
  discord_id: string | null;
  arrested_at: string;
  arresting_officer: string | null;
  agency: string | null;
  location: string | null;
  narrative: string | null;
  status: CourtCaseStatus;
  visibility: "public" | "sealed";
  created_by: number | null;
  created_at: string;
  updated_at: string;
};

type CourtChargeRow = {
  id: number;
  case_id: number;
  charge_name: string;
  charge_code: string | null;
  severity: CourtCharge["severity"];
  status: CourtCharge["status"];
  expunged_at: string | null;
  expunged_by: number | null;
  created_at: string;
};

type CourtAppealRow = {
  id: number;
  case_id: number;
  filed_by: number;
  reason: string;
  status: CourtAppealStatus;
  reviewed_by: number | null;
  reviewed_at: string | null;
  reviewer_notes: string | null;
  filed_at: string;
};

type CourtCaseWithChargesRow = {
  case: CourtCaseRow;
  charges: CourtChargeRow[] | null;
};

type DbMutationError = {
  code?: string;
  message?: string;
};

const USER_FACING_COURT_ERRORS = new Set([
  "At least one charge is required.",
  "Case not found.",
  "You can only appeal your own court records.",
  "This case cannot be appealed.",
  "This case has already been expunged.",
  "An appeal is already pending for this case.",
  "Appeals are only available 30 days after the arrest date.",
  "Appeal not found.",
  "This appeal has already been reviewed.",
  "Invalid appeal decision.",
]);

function throwCourtMutationError(
  error: DbMutationError,
  duplicateMessage?: string,
): never {
  if (error.code === "23505" && duplicateMessage) {
    throw new Error(duplicateMessage);
  }
  if (error.message && USER_FACING_COURT_ERRORS.has(error.message)) {
    throw new Error(error.message);
  }
  throw error;
}

function rowToCase(row: CourtCaseRow): CourtCase {
  return {
    id: row.id,
    caseNumber: row.case_number,
    characterName: row.character_name,
    discordId: row.discord_id,
    arrestedAt: row.arrested_at,
    arrestingOfficer: row.arresting_officer,
    agency: row.agency,
    location: row.location,
    narrative: row.narrative,
    status: row.status,
    visibility: row.visibility,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToCharge(row: CourtChargeRow): CourtCharge {
  return {
    id: row.id,
    caseId: row.case_id,
    chargeName: row.charge_name,
    chargeCode: row.charge_code,
    severity: row.severity,
    status: row.status,
    expungedAt: row.expunged_at,
    expungedBy: row.expunged_by,
    createdAt: row.created_at,
  };
}

function rowToAppeal(row: CourtAppealRow): CourtAppeal {
  return {
    id: row.id,
    caseId: row.case_id,
    filedBy: row.filed_by,
    reason: row.reason,
    status: row.status,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    reviewerNotes: row.reviewer_notes,
    filedAt: row.filed_at,
  };
}

async function loadChargesForCases(caseIds: number[]): Promise<Map<number, CourtCharge[]>> {
  const map = new Map<number, CourtCharge[]>();
  if (caseIds.length === 0) return map;

  const { data, error } = await getSupabase()
    .from("court_charges")
    .select("*")
    .in("case_id", caseIds)
    .order("id", { ascending: true });

  if (error) throw error;

  for (const row of (data ?? []) as CourtChargeRow[]) {
    const list = map.get(row.case_id) ?? [];
    list.push(rowToCharge(row));
    map.set(row.case_id, list);
  }
  return map;
}

function attachCharges(
  cases: CourtCase[],
  chargeMap: Map<number, CourtCharge[]>,
): CourtRecordSearchResult[] {
  return cases.map((courtCase) => ({
    ...courtCase,
    charges: chargeMap.get(courtCase.id) ?? [],
  }));
}

export async function createCourtCase(
  input: CreateCourtCaseInput,
  createdBy: number | null,
): Promise<CourtRecordSearchResult> {
  const db = getSupabase();
  const { data, error } = await db.rpc("create_court_case_with_charges", {
    p_case_number: input.caseNumber,
    p_character_name: input.characterName,
    p_discord_id: input.discordId ?? null,
    p_arrested_at: input.arrestedAt,
    p_arresting_officer: input.arrestingOfficer ?? null,
    p_agency: input.agency ?? null,
    p_location: input.location ?? null,
    p_narrative: input.narrative ?? null,
    p_created_by: createdBy,
    p_charges: input.charges.map((charge) => ({
      charge_name: charge.chargeName,
      charge_code: charge.chargeCode ?? null,
      severity: charge.severity ?? "misdemeanor",
    })),
  });

  if (error) {
    throwCourtMutationError(
      error,
      "A case with this case number already exists.",
    );
  }

  const result = data as CourtCaseWithChargesRow | null;
  if (!result?.case) {
    throw new Error("Court case creation did not return a case.");
  }

  const courtCase = rowToCase(result.case);

  return {
    ...courtCase,
    charges: (result.charges ?? []).map(rowToCharge),
  };
}

export async function searchPublicRecords(
  query: string,
  limit = 25,
): Promise<CourtRecordSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const { data, error } = await getSupabase()
    .from("court_cases")
    .select("*")
    .eq("visibility", "public")
    .in("status", ["active", "appeal_pending"])
    .ilike("character_name", `%${trimmed}%`)
    .order("arrested_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  const cases = ((data ?? []) as CourtCaseRow[]).map(rowToCase);
  const chargeMap = await loadChargesForCases(cases.map((c) => c.id));
  return attachCharges(cases, chargeMap);
}

export async function listCasesForUser(
  discordId: string,
): Promise<CourtRecordSearchResult[]> {
  const { data, error } = await getSupabase()
    .from("court_cases")
    .select("*")
    .eq("discord_id", discordId)
    .order("arrested_at", { ascending: false });

  if (error) throw error;

  const cases = ((data ?? []) as CourtCaseRow[]).map(rowToCase);
  const chargeMap = await loadChargesForCases(cases.map((c) => c.id));
  return attachCharges(cases, chargeMap);
}

export async function getCaseById(id: number): Promise<CourtRecordSearchResult | null> {
  const { data, error } = await getSupabase()
    .from("court_cases")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const courtCase = rowToCase(data as CourtCaseRow);
  const chargeMap = await loadChargesForCases([courtCase.id]);
  return {
    ...courtCase,
    charges: chargeMap.get(courtCase.id) ?? [],
  };
}

export async function fileAppeal(
  caseId: number,
  filedBy: number,
  filedByDiscordId: string,
  reason: string,
): Promise<CourtAppeal> {
  const db = getSupabase();
  const { data, error } = await db.rpc("file_court_appeal_atomic", {
    p_case_id: caseId,
    p_filed_by: filedBy,
    p_filed_by_discord_id: filedByDiscordId,
    p_reason: reason,
  });

  if (error) {
    throwCourtMutationError(error, "An appeal is already pending for this case.");
  }

  return rowToAppeal(data as CourtAppealRow);
}

export async function listAppealQueue(): Promise<CourtAppeal[]> {
  const { data, error } = await getSupabase()
    .from("court_appeals")
    .select("*")
    .eq("status", "pending")
    .order("filed_at", { ascending: true });

  if (error) throw error;

  const appeals = ((data ?? []) as CourtAppealRow[]).map(rowToAppeal);
  if (appeals.length === 0) return [];

  const caseIds = [...new Set(appeals.map((a) => a.caseId))];
  const cases = await Promise.all(caseIds.map((id) => getCaseById(id)));
  const caseMap = new Map(
    cases.filter(Boolean).map((c) => [c!.id, c!]),
  );

  const filerIds = [...new Set(appeals.map((a) => a.filedBy))];
  const { data: users, error: userError } = await getSupabase()
    .from("users")
    .select("id, name")
    .in("id", filerIds);

  if (userError) throw userError;

  const nameMap = new Map(
    ((users ?? []) as Array<{ id: number; name: string }>).map((u) => [u.id, u.name]),
  );

  return appeals.map((appeal) => ({
    ...appeal,
    case: caseMap.get(appeal.caseId),
    filerName: nameMap.get(appeal.filedBy) ?? "Unknown",
  }));
}

export async function getAppealById(id: number): Promise<CourtAppeal | null> {
  const { data, error } = await getSupabase()
    .from("court_appeals")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const appeal = rowToAppeal(data as CourtAppealRow);
  const courtCase = await getCaseById(appeal.caseId);

  const { data: filer, error: filerError } = await getSupabase()
    .from("users")
    .select("name")
    .eq("id", appeal.filedBy)
    .maybeSingle();

  if (filerError) throw filerError;

  return {
    ...appeal,
    case: courtCase ?? undefined,
    filerName: (filer as { name: string } | null)?.name ?? "Unknown",
  };
}

export async function decideAppeal(
  appealId: number,
  decision: "granted" | "denied",
  reviewerId: number,
  reviewerNotes?: string | null,
): Promise<CourtAppeal> {
  const db = getSupabase();
  const { data, error } = await db.rpc("decide_court_appeal_atomic", {
    p_appeal_id: appealId,
    p_decision: decision,
    p_reviewer_id: reviewerId,
    p_reviewer_notes: reviewerNotes ?? null,
  });

  if (error) {
    throwCourtMutationError(error);
  }

  return rowToAppeal(data as CourtAppealRow);
}

export async function sealCase(caseId: number): Promise<CourtCase> {
  const { data, error } = await getSupabase()
    .from("court_cases")
    .update({
      status: "sealed",
      visibility: "sealed",
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId)
    .select("*")
    .single();

  if (error) throw error;
  return rowToCase(data as CourtCaseRow);
}
