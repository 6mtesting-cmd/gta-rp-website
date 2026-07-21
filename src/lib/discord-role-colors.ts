import type { CSSProperties } from "react";

import { getDiscordGuildRoles, guildRoleColorById } from "./discord-guild-roles";
import type { MemberListItem } from "./staff-users";
import {
  ROLE_HIERARCHY,
  getDiscordRoles,
  isStaffRole,
  type StaffRole,
} from "./roles";

export type StaffRoleColorMap = Record<StaffRole, string | null>;

function emptyColorMap(): StaffRoleColorMap {
  return Object.fromEntries(
    ROLE_HIERARCHY.map((role) => [role, null]),
  ) as StaffRoleColorMap;
}

export async function fetchStaffRoleColorMap(): Promise<StaffRoleColorMap> {
  const roles = await getDiscordGuildRoles();
  if (roles.length === 0) return emptyColorMap();

  const discordRoles = getDiscordRoles();

  return Object.fromEntries(
    ROLE_HIERARCHY.map((role) => [
      role,
      guildRoleColorById(roles, discordRoles[role]),
    ]),
  ) as StaffRoleColorMap;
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
