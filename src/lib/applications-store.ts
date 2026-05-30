import { getSupabase } from "./supabase";
import type { StaffApplication } from "./staff-application";
import { scenarioQuestions } from "./scenario-questions";

export type ApplicationStatus = "pending" | "accepted" | "denied" | "under_review";

export type StoredApplication = {
  id: number;
  discordUsername: string;
  discordId: string;
  inGameName: string;
  age: string;
  timezone: string;
  hoursPerWeek: string;
  role: string;
  experience: string;
  whyStaff: string;
  scenarios: Record<string, string>;
  status: ApplicationStatus;
  discordMessageId: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

type ApplicationRow = {
  id: number;
  discord_username: string;
  discord_id: string;
  in_game_name: string;
  age: string;
  timezone: string;
  hours_per_week: string;
  role: string;
  experience: string;
  why_staff: string;
  scenarios_json: string;
  status: ApplicationStatus;
  discord_message_id: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

function rowToApplication(row: ApplicationRow): StoredApplication {
  return {
    id: row.id,
    discordUsername: row.discord_username,
    discordId: row.discord_id,
    inGameName: row.in_game_name,
    age: row.age,
    timezone: row.timezone,
    hoursPerWeek: row.hours_per_week,
    role: row.role,
    experience: row.experience,
    whyStaff: row.why_staff,
    scenarios: JSON.parse(row.scenarios_json) as Record<string, string>,
    status: row.status,
    discordMessageId: row.discord_message_id,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
}

export async function saveApplication(
  application: StaffApplication,
  discordMessageId: string | null = null,
) {
  const scenarios = Object.fromEntries(
    scenarioQuestions.map((q) => [q.key, application[q.key]]),
  );

  const { data, error } = await getSupabase()
    .from("applications")
    .insert({
      discord_username: application.discordUsername,
      discord_id: application.discordId,
      in_game_name: application.inGameName,
      age: application.age,
      timezone: application.timezone,
      hours_per_week: application.hoursPerWeek,
      role: application.role,
      experience: application.experience,
      why_staff: application.whyStaff,
      scenarios_json: JSON.stringify(scenarios),
      discord_message_id: discordMessageId,
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id as number;
}

export type ApplicationSummary = {
  id: number;
  discordUsername: string;
  discordId: string;
  inGameName: string;
  status: ApplicationStatus;
  experience: string;
  whyStaff: string;
  reviewedBy: string | null;
  createdAt: string;
};

type ApplicationSummaryRow = {
  id: number;
  discord_username: string;
  discord_id: string;
  in_game_name: string;
  status: ApplicationStatus;
  experience: string;
  why_staff: string;
  reviewed_by: string | null;
  created_at: string;
};

// Only the columns the review UI renders — no scenario answers, age, timezone,
// etc. go over the wire.
export async function listApplicationSummaries(): Promise<ApplicationSummary[]> {
  const { data, error } = await getSupabase()
    .from("applications")
    .select(
      "id, discord_username, discord_id, in_game_name, status, experience, why_staff, reviewed_by, created_at",
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as ApplicationSummaryRow[]).map((row) => ({
    id: row.id,
    discordUsername: row.discord_username,
    discordId: row.discord_id,
    inGameName: row.in_game_name,
    status: row.status,
    experience: row.experience,
    whyStaff: row.why_staff,
    reviewedBy: row.reviewed_by,
    createdAt: row.created_at,
  }));
}

// True if this Discord ID already has an application still awaiting a decision.
// Used to stop duplicate-spam submissions from the public form.
export async function hasOpenApplication(discordId: string): Promise<boolean> {
  const { count, error } = await getSupabase()
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("discord_id", discordId)
    .in("status", ["pending", "under_review"]);

  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function setApplicationDiscordMessageId(
  id: number,
  discordMessageId: string,
) {
  const { error } = await getSupabase()
    .from("applications")
    .update({ discord_message_id: discordMessageId })
    .eq("id", id);

  if (error) throw error;
}

export async function getApplication(id: number) {
  const { data, error } = await getSupabase()
    .from("applications")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToApplication(data as ApplicationRow) : null;
}

// Atomic guard against a double-review race: the update only matches rows that
// are still open, and we report whether a row actually changed. Two concurrent
// reviews of the same application can't both win.
export async function updateApplicationReview(
  id: number,
  status: ApplicationStatus,
  reviewedBy: string,
): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("applications")
    .update({
      status,
      reviewed_by: reviewedBy,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .in("status", ["pending", "under_review"])
    .select("id");

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

export function statusFromReviewAction(
  action: "accept" | "deny" | "review",
): ApplicationStatus {
  switch (action) {
    case "accept":
      return "accepted";
    case "deny":
      return "denied";
    case "review":
      return "under_review";
  }
}
