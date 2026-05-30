import { unstable_cache } from "next/cache";
import { fetchGroupedDiscordStaffMembers } from "@/lib/discord-staff";

export const getGroupedDiscordStaffMembers = unstable_cache(
  fetchGroupedDiscordStaffMembers,
  ["discord-staff-grouped-v4"],
  { revalidate: 300 },
);
