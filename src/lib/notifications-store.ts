import { getSupabase } from "./supabase";
import type { AppNotification, NotificationInput } from "./notification-types";

type NotificationRow = {
  id: number;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

function rowToNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    type: row.type,
    message: row.message,
    link: row.link,
    read: row.read,
    createdAt: row.created_at,
  };
}

// Resilient by design: notification creation is a side effect of other features
// (a new follower, an application update, etc.) and must never break the action
// that triggered it. All errors are swallowed and logged.
export async function createNotification(
  input: NotificationInput,
): Promise<void> {
  try {
    const { error } = await getSupabase().from("notifications").insert({
      user_id: input.userId,
      type: input.type,
      message: input.message,
      link: input.link ?? null,
    });

    if (error) throw error;
  } catch (error) {
    console.error("Failed to create notification:", error);
  }
}

// Newest first.
export async function listNotifications(
  userId: number,
  limit = 30,
): Promise<AppNotification[]> {
  const { data, error } = await getSupabase()
    .from("notifications")
    .select("id, type, message, link, read, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return ((data ?? []) as NotificationRow[]).map(rowToNotification);
}

export async function countUnread(userId: number): Promise<number> {
  const { count, error } = await getSupabase()
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("read", false);

  if (error) throw error;
  return count ?? 0;
}

// Marks a single notification read, scoped to its owner so a user can't touch
// another user's rows.
export async function markRead(userId: number, id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("notifications")
    .update({ read: true })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function markAllRead(userId: number): Promise<void> {
  const { error } = await getSupabase()
    .from("notifications")
    .update({ read: true })
    .eq("user_id", userId)
    .eq("read", false);

  if (error) throw error;
}
