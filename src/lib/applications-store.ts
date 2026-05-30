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

export function toStaffApplication(stored: StoredApplication): StaffApplication {
  const base = {
    discordUsername: stored.discordUsername,
    discordId: stored.discordId,
    inGameName: stored.inGameName,
    age: stored.age,
    timezone: stored.timezone,
    hoursPerWeek: stored.hoursPerWeek,
    role: stored.role as StaffApplication["role"],
    experience: stored.experience,
    whyStaff: stored.whyStaff,
    agreedToRules: true,
  };

  for (const question of scenarioQuestions) {
    (base as StaffApplication)[question.key] = stored.scenarios[question.key] ?? "";
  }

  return base as StaffApplication;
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

export async function listApplications() {
  const { data, error } = await getSupabase()
    .from("applications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as ApplicationRow[]).map(rowToApplication);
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

export async function updateApplicationReview(
  id: number,
  status: ApplicationStatus,
  reviewedBy: string,
) {
  const { error } = await getSupabase()
    .from("applications")
    .update({
      status,
      reviewed_by: reviewedBy,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) throw error;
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
