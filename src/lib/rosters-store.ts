import { getSupabase } from "./supabase";
import type {
  Roster,
  RosterSummary,
  RosterMemberStatus,
  RosterMemberEdit,
} from "./roster-types";

// Postgres unique-violation SQLSTATE, surfaced by Supabase on constraint hits.
const UNIQUE_VIOLATION = "23505";

type RosterRow = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
};

function rowToRoster(row: RosterRow): Roster {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    sortOrder: row.sort_order,
  };
}

const ROSTER_COLUMNS = "id, slug, name, description, sort_order";

export async function listRosters(): Promise<RosterSummary[]> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("rosters")
    .select(ROSTER_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;

  const rosters = (data ?? []) as RosterRow[];

  const summaries = await Promise.all(
    rosters.map(async (row) => {
      const { count, error: countError } = await supabase
        .from("roster_members")
        .select("id", { count: "exact", head: true })
        .eq("roster_id", row.id);

      if (countError) throw countError;

      return { ...rowToRoster(row), memberCount: count ?? 0 };
    }),
  );

  return summaries;
}

export async function getRosterBySlug(slug: string): Promise<Roster | null> {
  const { data, error } = await getSupabase()
    .from("rosters")
    .select(ROSTER_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToRoster(data as RosterRow) : null;
}

export async function getRosterById(id: number): Promise<Roster | null> {
  const { data, error } = await getSupabase()
    .from("rosters")
    .select(ROSTER_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? rowToRoster(data as RosterRow) : null;
}

export type RosterMembershipSummary = {
  slug: string;
  name: string;
  rank: string | null;
};

export async function listRosterMembershipsForDiscordId(
  discordId: string,
): Promise<RosterMembershipSummary[]> {
  const { data, error } = await getSupabase()
    .from("roster_members")
    .select("rank, rosters!inner(slug, name)")
    .eq("discord_id", discordId)
    .eq("hidden", false);

  if (error) throw error;

  type RosterJoinRow = {
    rank: string | null;
    rosters: { slug: string; name: string };
  };

  return ((data ?? []) as unknown as RosterJoinRow[]).map((row) => ({
    slug: row.rosters.slug,
    name: row.rosters.name,
    rank: row.rank,
  }));
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function uniqueSlug(base: string): Promise<string> {
  const supabase = getSupabase();
  const seed = base || "roster";

  let candidate = seed;
  let suffix = 2;

  // Probe for collisions; on a clash, append -2, -3, ... until free.
  while (true) {
    const { data, error } = await supabase
      .from("rosters")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();

    if (error) throw error;
    if (!data) return candidate;

    candidate = `${seed}-${suffix}`;
    suffix += 1;
  }
}

export async function createRoster(
  input: { name: string; description?: string | null },
  createdBy: number,
): Promise<Roster> {
  const slug = await uniqueSlug(slugify(input.name));

  const { data, error } = await getSupabase()
    .from("rosters")
    .insert({
      slug,
      name: input.name,
      description: input.description ?? null,
      created_by: createdBy,
    })
    .select(ROSTER_COLUMNS)
    .single();

  if (error) throw error;
  return rowToRoster(data as RosterRow);
}

export async function updateRoster(
  id: number,
  patch: { name?: string; description?: string | null; sortOrder?: number },
): Promise<void> {
  const update: Record<string, string | number | null> = {};

  if (patch.name !== undefined) update.name = patch.name;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.sortOrder !== undefined) update.sort_order = patch.sortOrder;

  if (Object.keys(update).length === 0) return;

  const { error } = await getSupabase()
    .from("rosters")
    .update(update)
    .eq("id", id);

  if (error) throw error;
}

export async function deleteRoster(id: number): Promise<void> {
  // roster_members rows are removed by the FK ON DELETE CASCADE.
  const { error } = await getSupabase().from("rosters").delete().eq("id", id);
  if (error) throw error;
}

export type RosterMemberRow = {
  id: number;
  rosterId: number;
  discordId: string;
  displayName: string;
  image: string | null;
  rank: string | null;
  callsign: string | null;
  badgeNumber: string | null;
  status: RosterMemberStatus;
  notes: string | null;
  hidden: boolean;
  autoSynced: boolean;
  sortOrder: number;
};

type RosterMemberDbRow = {
  id: number;
  roster_id: number;
  discord_id: string;
  display_name: string;
  image: string | null;
  rank: string | null;
  callsign: string | null;
  badge_number: string | null;
  status: RosterMemberStatus;
  notes: string | null;
  hidden: boolean;
  auto_synced: boolean;
  sort_order: number;
};

const MEMBER_COLUMNS =
  "id, roster_id, discord_id, display_name, image, rank, callsign, badge_number, status, notes, hidden, auto_synced, sort_order";

function rowToMember(row: RosterMemberDbRow): RosterMemberRow {
  return {
    id: row.id,
    rosterId: row.roster_id,
    discordId: row.discord_id,
    displayName: row.display_name,
    image: row.image,
    rank: row.rank,
    callsign: row.callsign,
    badgeNumber: row.badge_number,
    status: row.status,
    notes: row.notes,
    hidden: row.hidden,
    autoSynced: row.auto_synced,
    sortOrder: row.sort_order,
  };
}

export async function getRosterMembers(
  rosterId: number,
): Promise<RosterMemberRow[]> {
  const { data, error } = await getSupabase()
    .from("roster_members")
    .select(MEMBER_COLUMNS)
    .eq("roster_id", rosterId)
    .order("sort_order", { ascending: true })
    .order("display_name", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as RosterMemberDbRow[]).map(rowToMember);
}

export async function getRosterMemberById(
  memberId: number,
): Promise<{ id: number; rosterId: number; discordId: string } | null> {
  const { data, error } = await getSupabase()
    .from("roster_members")
    .select("id, roster_id, discord_id")
    .eq("id", memberId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as Pick<
    RosterMemberDbRow,
    "id" | "roster_id" | "discord_id"
  >;
  return { id: row.id, rosterId: row.roster_id, discordId: row.discord_id };
}

export async function isOnRoster(
  rosterId: number,
  discordId: string,
): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("roster_members")
    .select("id")
    .eq("roster_id", rosterId)
    .eq("discord_id", discordId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function isOnAnyRoster(discordId: string): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("roster_members")
    .select("id")
    .eq("discord_id", discordId)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function addRosterMember(
  rosterId: number,
  member: {
    discordId: string;
    displayName: string;
    image: string | null;
    rank?: string | null;
    callsign?: string | null;
    badgeNumber?: string | null;
    notes?: string | null;
  },
  addedBy: number | null,
): Promise<{ ok: true } | { ok: false; reason: "duplicate" }> {
  const { error } = await getSupabase()
    .from("roster_members")
    .insert({
      roster_id: rosterId,
      discord_id: member.discordId,
      display_name: member.displayName,
      image: member.image,
      rank: member.rank ?? null,
      callsign: member.callsign ?? null,
      badge_number: member.badgeNumber ?? null,
      notes: member.notes ?? null,
      added_by: addedBy,
      auto_synced: addedBy === null,
    });

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return { ok: false, reason: "duplicate" };
    }
    throw error;
  }

  return { ok: true };
}

export async function updateRosterMember(
  memberId: number,
  edit: RosterMemberEdit,
): Promise<void> {
  const update: Record<string, string | number | boolean | null> = {};

  if ("rank" in edit) update.rank = edit.rank ?? null;
  if ("callsign" in edit) update.callsign = edit.callsign ?? null;
  if ("badgeNumber" in edit) update.badge_number = edit.badgeNumber ?? null;
  if ("status" in edit && edit.status !== undefined) update.status = edit.status;
  if ("notes" in edit) update.notes = edit.notes ?? null;
  if ("hidden" in edit && edit.hidden !== undefined) update.hidden = edit.hidden;
  if ("sortOrder" in edit && edit.sortOrder !== undefined) {
    update.sort_order = edit.sortOrder;
  }

  if (Object.keys(update).length === 0) return;
  update.auto_synced = false;

  const { error } = await getSupabase()
    .from("roster_members")
    .update(update)
    .eq("id", memberId);

  if (error) throw error;
}

export async function syncRosterMemberFromDiscord(
  memberId: number,
  patch: {
    displayName: string;
    image: string | null;
    rank: string | null;
  },
): Promise<void> {
  const { error } = await getSupabase()
    .from("roster_members")
    .update({
      display_name: patch.displayName,
      image: patch.image,
      rank: patch.rank,
    })
    .eq("id", memberId);

  if (error) throw error;
}

export async function removeAutoRosterMember(memberId: number): Promise<void> {
  const { error } = await getSupabase()
    .from("roster_members")
    .delete()
    .eq("id", memberId)
    .eq("auto_synced", true)
    .eq("hidden", false);

  if (error) throw error;
}

export async function removeRosterMember(memberId: number): Promise<void> {
  const { error } = await getSupabase()
    .from("roster_members")
    .delete()
    .eq("id", memberId);

  if (error) throw error;
}

export async function removeAutoRosterMemberFromRoster(
  rosterId: number,
  discordId: string,
): Promise<void> {
  const { error } = await getSupabase()
    .from("roster_members")
    .delete()
    .eq("roster_id", rosterId)
    .eq("discord_id", discordId)
    .eq("auto_synced", true)
    .eq("hidden", false);

  if (error) throw error;
}

export async function removeRosterMemberFromRoster(
  rosterId: number,
  discordId: string,
): Promise<void> {
  const { error } = await getSupabase()
    .from("roster_members")
    .delete()
    .eq("roster_id", rosterId)
    .eq("discord_id", discordId);

  if (error) throw error;
}
