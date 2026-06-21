import {
  canGrantManualAccoladeLabel,
  canRemoveManualAccoladeLabel,
  getManualAccoladeOption,
} from "./manual-accolades";
import { hasRoleAtLeast, type StaffRole } from "./roles";

export function canManageProfileAccolades(
  role: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  if (isWebmaster) return true;
  return hasRoleAtLeast(role, "COMMUNITY_DIRECTOR");
}

export function canGrantProfileAccolade(
  label: string,
  grantorDiscordId: string,
  role: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  const option = getManualAccoladeOption(label);
  if (option?.restrictedToMinRole) {
    return canGrantManualAccoladeLabel(
      label,
      grantorDiscordId,
      role,
      isWebmaster,
    );
  }

  if (!canManageProfileAccolades(role, isWebmaster)) return false;
  return canGrantManualAccoladeLabel(
    label,
    grantorDiscordId,
    role,
    isWebmaster,
  );
}

export function canRemoveProfileAccolade(
  label: string,
  removerDiscordId: string,
  role: StaffRole | null,
  isWebmaster: boolean,
): boolean {
  const option = getManualAccoladeOption(label);
  if (option?.restrictedToMinRole) {
    return canRemoveManualAccoladeLabel(
      label,
      removerDiscordId,
      role,
      isWebmaster,
    );
  }

  if (!canManageProfileAccolades(role, isWebmaster)) return false;
  return canRemoveManualAccoladeLabel(
    label,
    removerDiscordId,
    role,
    isWebmaster,
  );
}
