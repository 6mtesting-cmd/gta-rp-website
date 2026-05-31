import type { OnlineStatus } from "./profile-types";

const ONLINE_WINDOW_MS = 5 * 60 * 1000; // active within the last 5 minutes

// True if the user was active within the last 5 minutes.
export function isOnline(lastActive: string | null): boolean {
  if (!lastActive) return false;
  const ts = Date.parse(lastActive);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= ONLINE_WINDOW_MS;
}

function relativeLabel(ts: number): string {
  const diffMs = Math.max(0, Date.now() - ts);
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function onlineStatus(lastActive: string | null): OnlineStatus {
  if (!lastActive) return { isOnline: false, label: "Offline" };

  const ts = Date.parse(lastActive);
  if (Number.isNaN(ts)) return { isOnline: false, label: "Offline" };

  if (Date.now() - ts <= ONLINE_WINDOW_MS) {
    return { isOnline: true, label: "Online now" };
  }

  return { isOnline: false, label: relativeLabel(ts) };
}
