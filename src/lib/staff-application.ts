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

export function validateStaffApplication(
  data: Partial<StaffApplication>,
): string | null {
  if (!data.discordUsername?.trim()) return "Discord username is required.";
  if (!data.discordId?.trim()) return "Discord ID is required.";
  if (!/^\d{17,20}$/.test(data.discordId.trim())) {
    return "Discord ID must be a 17–20 digit number.";
  }
  if (!data.inGameName?.trim()) return "In-game name is required.";
  if (!data.age?.trim()) return "Age is required.";
  if (Number(data.age) < 16) return "You must be at least 16 to apply.";
  if (!data.timezone?.trim()) return "Timezone is required.";
  if (!data.hoursPerWeek?.trim()) return "Hours per week is required.";
  if (data.role !== staffRole) {
    return "Invalid staff role.";
  }
  if (!data.experience?.trim() || data.experience.trim().length < 20) {
    return "Please describe your experience (at least 20 characters).";
  }
  if (!data.whyStaff?.trim() || data.whyStaff.trim().length < 30) {
    return "Please explain why you want to be staff (at least 30 characters).";
  }

  for (let i = 0; i < scenarioQuestions.length; i++) {
    const question = scenarioQuestions[i];
    const answer = data[question.key]?.trim() ?? "";
    if (answer.length < question.minLength) {
      return `Please answer scenario question ${i + 1} (${question.minLength}+ characters).`;
    }
  }

  if (!data.agreedToRules) {
    return "You must agree to the server rules and staff expectations.";
  }
  return null;
}
