import { parseRoleIds } from "@/lib/discord-roster";

const DEFAULT_POLICE_ROLE_IDS = [
  "1399256969445118002", // Chief
  "1399432507333545994", // Assistant Chief
  "1399255487807098961", // Command
  "1399245689527074846", // Supervision
  "1399243655298023444", // Officer tier
  "1399255196277673994",
  "1399242348688441344",
];

export function getPoliceRoleIds() {
  const configured = process.env.DISCORD_POLICE_ROLE_IDS?.trim();
  if (configured) {
    return parseRoleIds(configured, configured);
  }

  return DEFAULT_POLICE_ROLE_IDS;
}
