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
  DEVELOPMENT_MANAGER: "🛠️",
  COMMUNITY_DIRECTOR: "📣",
  SR_MANAGEMENT: "📊",
  MANAGEMENT: "📋",
  SR_ADMIN: "⚔️",
  ADMIN: "🛡️",
  MODERATOR: "🔨",
  MEMBER: "👤",
};

const DEFAULT_OVERSIGHT_ROLE_ID = "1436450316081168474";

const POLICE_RANK_EMOJIS = [
  "⭐",
  "🎖️",
  "🎖️",
  "📢",
  "🔶",
  "📢",
  "🔷",
  "👮",
  "👮",
  "👮",
] as const;

const ELECTED_RANK_EMOJIS = ["🏛️", "🏛️", "🏙️"] as const;

const NAME_EMOJI_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/deputy chief/i, "🎖️"],
  [/assistant chief/i, "🎖️"],
  [/chief/i, "⭐"],
  [/co[- ]?founder/i, "✨"],
  [/founder/i, "👑"],
  [/director of development/i, "💻"],
  [/lead developer/i, "💻"],
  [/development manager/i, "🛠️"],
  [/community director/i, "📣"],
  [/sr\.?\s*management|senior management/i, "📊"],
  [/management/i, "📋"],
  [/oversight/i, "👁️"],
  [/senior admin|sr\.?\s*admin/i, "⚔️"],
  [/admin/i, "🛡️"],
  [/mod(?:erator)?/i, "🔨"],
  [/supervision/i, "🔷"],
  [/commander/i, "📢"],
  [/captain/i, "🔶"],
  [/command/i, "📢"],
  [/officer|deputy|trooper|detective|sergeant|lieutenant/i, "👮"],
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

  getElectedOfficialRoleIds().forEach((id, index) => {
    map[id] = ELECTED_RANK_EMOJIS[index] ?? "🏛️";
  });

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
