import type { CSSProperties } from "react";

import { roleColorHex } from "./discord-roster";
import type { MemberListItem } from "./staff-users";
import {
  ROLE_HIERARCHY,
  getDiscordRoles,
  isStaffRole,
  type StaffRole,
} from "./roles";

const DISCORD_API = "https://discord.com/api/v10";

export type StaffRoleColorMap = Record<StaffRole, string | null>;

function emptyColorMap(): StaffRoleColorMap {
  return Object.fromEntries(
    ROLE_HIERARCHY.map((role) => [role, null]),
  ) as StaffRoleColorMap;
}

export async function fetchStaffRoleColorMap(): Promise<StaffRoleColorMap> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return emptyColorMap();

  try {
    const response = await fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
      headers: { Authorization: `Bot ${botToken}` },
      next: { revalidate: 300 },
    });
    if (!response.ok) return emptyColorMap();

    const roles = (await response.json()) as { id: string; color: number }[];
    const colorById = new Map(
      roles.map((role) => [role.id, roleColorHex(role.color)]),
    );
    const discordRoles = getDiscordRoles();

    return Object.fromEntries(
      ROLE_HIERARCHY.map((role) => [
        role,
        colorById.get(discordRoles[role]) ?? null,
      ]),
    ) as StaffRoleColorMap;
  } catch (error) {
    console.error("Failed to load Discord role colors:", error);
    return emptyColorMap();
  }
}

export function roleColorForStaffRole(
  role: string | null,
  colorMap: StaffRoleColorMap,
): string | null {
  const key: StaffRole = isStaffRole(role) ? role : "MEMBER";
  return colorMap[key];
}

export function roleColorPillStyle(
  color: string | null,
): CSSProperties | undefined {
  if (!color) return undefined;

  return {
    "--staff-role-color": color,
    color: "var(--staff-role-color)",
    borderColor: "color-mix(in srgb, var(--staff-role-color) 40%, transparent)",
    backgroundColor:
      "color-mix(in srgb, var(--staff-role-color) 18%, rgb(7 7 11 / 0.82))",
  } as CSSProperties;
}

/** @deprecated Use RoleColorCardBorder for gradient borders. */
export function roleColorCardBorderStyle(
  color: string | null,
): CSSProperties | undefined {
  if (!color) return undefined;

  return {
    "--staff-role-color": color,
    borderColor: "color-mix(in srgb, var(--staff-role-color) 42%, transparent)",
  } as CSSProperties;
}

export function roleColorNameStyle(
  color: string | null,
): CSSProperties | undefined {
  if (!color) return undefined;

  return {
    backgroundImage: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 45%, white), ${color})`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
  } as CSSProperties;
}

export function enrichMembersWithRoleColors(
  members: MemberListItem[],
  colorMap: StaffRoleColorMap,
): MemberListItem[] {
  return members.map((member) => ({
    ...member,
    roleColor: roleColorForStaffRole(member.role, colorMap),
  }));
}
