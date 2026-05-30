import { staffRole } from "./site-config";
import {
  scenarioQuestions,
  type ScenarioAnswers,
} from "./scenario-questions";

export type StaffApplication = {
  discordUsername: string;
  discordId: string;
  inGameName: string;
  age: string;
  timezone: string;
  hoursPerWeek: string;
  role: typeof staffRole;
  experience: string;
  whyStaff: string;
  agreedToRules: boolean;
} & ScenarioAnswers;

// Upper bounds so a single submission can't dump megabytes into the database.
// These are generous relative to the form's intent but cut off abuse.
const MAX_SHORT_FIELD = 100;
const MAX_LONG_FIELD = 5000;
const MAX_SCENARIO_ANSWER = 5000;

export function validateStaffApplication(
  data: Partial<StaffApplication>,
): string | null {
  if (!data.discordUsername?.trim()) return "Discord username is required.";
  if (data.discordUsername.trim().length > MAX_SHORT_FIELD) {
    return "Discord username is too long.";
  }
  if (!data.discordId?.trim()) return "Discord ID is required.";
  if (!/^\d{17,20}$/.test(data.discordId.trim())) {
    return "Discord ID must be a 17–20 digit number.";
  }
  if (!data.inGameName?.trim()) return "In-game name is required.";
  if (data.inGameName.trim().length > MAX_SHORT_FIELD) {
    return "In-game name is too long.";
  }
  if (!data.age?.trim()) return "Age is required.";
  if (!/^\d{1,3}$/.test(data.age.trim())) return "Age must be a number.";
  const age = Number(data.age.trim());
  if (age < 16) return "You must be at least 16 to apply.";
  if (age > 99) return "Please enter a valid age.";
  if (!data.timezone?.trim()) return "Timezone is required.";
  if (data.timezone.trim().length > MAX_SHORT_FIELD) {
    return "Timezone is too long.";
  }
  if (!data.hoursPerWeek?.trim()) return "Hours per week is required.";
  if (data.hoursPerWeek.trim().length > MAX_SHORT_FIELD) {
    return "Hours per week is too long.";
  }
  if (data.role !== staffRole) {
    return "Invalid staff role.";
  }
  if (!data.experience?.trim() || data.experience.trim().length < 20) {
    return "Please describe your experience (at least 20 characters).";
  }
  if (data.experience.trim().length > MAX_LONG_FIELD) {
    return "Your experience answer is too long.";
  }
  if (!data.whyStaff?.trim() || data.whyStaff.trim().length < 30) {
    return "Please explain why you want to be staff (at least 30 characters).";
  }
  if (data.whyStaff.trim().length > MAX_LONG_FIELD) {
    return "Your answer is too long.";
  }

  for (let i = 0; i < scenarioQuestions.length; i++) {
    const question = scenarioQuestions[i];
    const answer = data[question.key]?.trim() ?? "";
    if (answer.length < question.minLength) {
      return `Please answer scenario question ${i + 1} (${question.minLength}+ characters).`;
    }
    if (answer.length > MAX_SCENARIO_ANSWER) {
      return `Scenario question ${i + 1} answer is too long.`;
    }
  }

  if (!data.agreedToRules) {
    return "You must agree to the server rules and staff expectations.";
  }
  return null;
}
