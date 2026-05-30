import { getDb } from "./db";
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

export function saveApplication(
  application: StaffApplication,
  discordMessageId: string | null = null,
) {
  const scenarios = Object.fromEntries(
    scenarioQuestions.map((q) => [q.key, application[q.key]]),
  );

  const result = getDb()
    .prepare(
      `INSERT INTO applications (
        discord_username, discord_id, in_game_name, age, timezone,
        hours_per_week, role, experience, why_staff, scenarios_json,
        discord_message_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      application.discordUsername,
      application.discordId,
      application.inGameName,
      application.age,
      application.timezone,
      application.hoursPerWeek,
      application.role,
      application.experience,
      application.whyStaff,
      JSON.stringify(scenarios),
      discordMessageId,
    );

  return Number(result.lastInsertRowid);
}

export function listApplications() {
  const rows = getDb()
    .prepare(
      `SELECT * FROM applications ORDER BY datetime(created_at) DESC`,
    )
    .all() as ApplicationRow[];

  return rows.map(rowToApplication);
}

export function getApplication(id: number) {
  const row = getDb()
    .prepare(`SELECT * FROM applications WHERE id = ?`)
    .get(id) as ApplicationRow | undefined;

  return row ? rowToApplication(row) : null;
}

export function updateApplicationReview(
  id: number,
  status: ApplicationStatus,
  reviewedBy: string,
) {
  getDb()
    .prepare(
      `UPDATE applications
       SET status = ?, reviewed_by = ?, reviewed_at = datetime('now')
       WHERE id = ?`,
    )
    .run(status, reviewedBy, id);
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
