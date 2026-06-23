import { getDojRoleIds, getElectedOfficialRoleIds } from "./discord-doj";
import { getOgRoleIds } from "./discord-og";
import { getPoliceRoleIds } from "./discord-police";
import { getStaffRoleIds } from "./discord-staff";
import type { ProfileRank } from "./profile-ranks";
import { getDiscordRoles, type StaffRole } from "./roles";

const STAFF_ROLE_EMOJIS: Record<StaffRole, string> = {
  FOUNDER: "👑",
  CO_FOUNDER: "✨",
  LEAD_DEVELOPER: "💻",
  COMMUNITY_DIRECTOR: "📣",
  MANAGEMENT: "📋",
  ADMIN: "🛡️",
  MODERATOR: "🔨",
  MEMBER: "👤",
};

const DEFAULT_OVERSIGHT_ROLE_ID = "1436450316081168474";
const DEFAULT_GOVERNOR_ROLE_ID = "1518054335244664907";
const DEFAULT_MAYOR_ROLE_ID = "1510409929112944842";

const POLICE_RANK_EMOJIS = ["⭐", "🎖️", "📢", "🔷", "👮", "👮", "👮"] as const;

const NAME_EMOJI_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/assistant chief/i, "🎖️"],
  [/chief/i, "⭐"],
  [/co[- ]?founder/i, "✨"],
  [/founder/i, "👑"],
  [/lead developer/i, "💻"],
  [/community director/i, "📣"],
  [/management/i, "📋"],
  [/oversight/i, "👁️"],
  [/admin/i, "🛡️"],
  [/mod(?:erator)?/i, "🔨"],
  [/supervision/i, "🔷"],
  [/command/i, "📢"],
  [/officer|deputy|trooper|detective|sergeant|lieutenant|captain/i, "👮"],
  [/federal judge/i, "⚖️"],
  [/judge/i, "⚖️"],
  [/governor/i, "🏛️"],
  [/mayor/i, "🏙️"],
  [/\bog\b/i, "💎"],
];

function envRoleId(key: string, fallback: string): string {
  return process.env[key]?.trim() || fallback;
}

function buildRoleIdEmojiMap(): Record<string, string> {
  const map: Record<string, string> = {};

  for (const [role, id] of Object.entries(getDiscordRoles())) {
    map[id] = STAFF_ROLE_EMOJIS[role as StaffRole];
  }

  map[envRoleId("DISCORD_OVERSIGHT_ROLE_ID", DEFAULT_OVERSIGHT_ROLE_ID)] =
    "👁️";

  getStaffRoleIds().forEach((id) => {
    if (!map[id]) map[id] = "🛡️";
  });

  getPoliceRoleIds().forEach((id, index) => {
    map[id] = POLICE_RANK_EMOJIS[index] ?? "👮";
  });

  for (const id of getDojRoleIds()) {
    map[id] = "⚖️";
  }

  map[
    envRoleId("DISCORD_DOJ_GOVERNOR_ROLE_ID", DEFAULT_GOVERNOR_ROLE_ID)
  ] = "🏛️";
  map[envRoleId("DISCORD_DOJ_MAYOR_ROLE_ID", DEFAULT_MAYOR_ROLE_ID)] = "🏙️";

  for (const id of getElectedOfficialRoleIds()) {
    if (!map[id]) map[id] = "🏛️";
  }

  for (const id of getOgRoleIds()) {
    map[id] = "💎";
  }

  return map;
}

let roleIdEmojiMap: Record<string, string> | null = null;

function getRoleIdEmojiMap(): Record<string, string> {
  if (!roleIdEmojiMap) {
    roleIdEmojiMap = buildRoleIdEmojiMap();
  }
  return roleIdEmojiMap;
}

function resolveRankEmojiByName(name: string): string | null {
  for (const [pattern, emoji] of NAME_EMOJI_PATTERNS) {
    if (pattern.test(name)) return emoji;
  }
  return null;
}

export function resolveProfileRankEmoji(rank: ProfileRank): string | null {
  if (rank.roleId) {
    const byId = getRoleIdEmojiMap()[rank.roleId];
    if (byId) return byId;
  }

  return resolveRankEmojiByName(rank.name);
}

export const MEMBER_RANK_EMOJI = "👤";
