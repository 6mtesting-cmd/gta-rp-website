import { fetchGuildMember } from "@/lib/discord-oauth";
import {
  memberHasPoliceCommand,
} from "@/lib/discord-police";
import { hasRoleAtLeast, type StaffRole } from "@/lib/roles";

export type RosterEditorContext = {
  discordId: string;
  role: StaffRole | null;
  isWebmaster: boolean;
  scopes: string[];
};

export type RosterEditAccess = {
  canEdit: boolean;
  canAddRemove: boolean;
  canEditStaffFields: boolean;
  canViewHidden: boolean;
};

const AUTO_SYNC_SLUGS = new Set(["staff", "police"]);

export function isAutoSyncedRoster(slug: string): boolean {
  return AUTO_SYNC_SLUGS.has(slug);
}

function hasAdminRosterOverride(ctx: RosterEditorContext): boolean {
  return ctx.isWebmaster || ctx.scopes.includes("rosters.manage");
}

export function canEditStaffRoster(ctx: RosterEditorContext): boolean {
  if (hasAdminRosterOverride(ctx)) return true;
  return hasRoleAtLeast(ctx.role, "COMMUNITY_DIRECTOR");
}

async function viewerHasPoliceCommand(discordId: string): Promise<boolean> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) return false;

  try {
    const member = await fetchGuildMember(botToken, guildId, discordId);
    if (!member) return false;
    return memberHasPoliceCommand(member.roles);
  } catch {
    return false;
  }
}

export async function canEditPoliceRoster(
  ctx: RosterEditorContext,
): Promise<boolean> {
  if (hasAdminRosterOverride(ctx)) return true;
  return viewerHasPoliceCommand(ctx.discordId);
}

export async function canEditRoster(
  slug: string,
  ctx: RosterEditorContext,
): Promise<boolean> {
  if (slug === "staff") return canEditStaffRoster(ctx);
  if (slug === "police") return canEditPoliceRoster(ctx);
  return hasAdminRosterOverride(ctx);
}

export async function getRosterEditAccess(
  slug: string,
  ctx: RosterEditorContext | null,
): Promise<RosterEditAccess> {
  if (!ctx) {
    return {
      canEdit: false,
      canAddRemove: false,
      canEditStaffFields: false,
      canViewHidden: false,
    };
  }

  const canEdit = await canEditRoster(slug, ctx);
  const admin = hasAdminRosterOverride(ctx);
  const staffLead = canEditStaffRoster(ctx);

  if (slug === "police") {
    return {
      canEdit,
      canAddRemove: admin,
      canEditStaffFields: admin,
      canViewHidden: admin || staffLead,
    };
  }

  if (slug === "staff") {
    return {
      canEdit: staffLead,
      canAddRemove: staffLead,
      canEditStaffFields: staffLead,
      canViewHidden: staffLead,
    };
  }

  return {
    canEdit: admin,
    canAddRemove: admin,
    canEditStaffFields: admin,
    canViewHidden: admin,
  };
}

export function toRosterEditorContext(ctx: {
  discordId: string;
  role: StaffRole | null;
  isWebmaster: boolean;
  scopes: string[];
}): RosterEditorContext {
  return {
    discordId: ctx.discordId,
    role: ctx.role,
    isWebmaster: ctx.isWebmaster,
    scopes: ctx.scopes,
  };
}
