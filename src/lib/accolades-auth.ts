import { hasRoleAtLeast, type StaffRole } from "./roles";

export function canManageProfileAccolades(
  role: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  if (isWebmaster) return true;
  return hasRoleAtLeast(role, "COMMUNITY_DIRECTOR");
}
