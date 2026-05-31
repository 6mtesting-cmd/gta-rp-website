// Shared contract for the notifications feature.

export type AppNotification = {
  id: number;
  type: string; // "follow" | "application" | "system" | ...
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

// Input for creating a notification (used by emit hooks across the app).
export type NotificationInput = {
  userId: number;
  type: string;
  message: string;
  link?: string | null;
};
