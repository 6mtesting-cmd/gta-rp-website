// Shared contract for the Discord webhooks feature. A webhook subscribes to one
// or more event keys; when an event fires, every enabled webhook subscribed to
// it receives a Discord-compatible embed payload.

export const WEBHOOK_EVENTS = [
  "application.submitted",
  "application.accepted",
  "application.denied",
  "member.joined",
  "roster.member_added",
  "roster.member_removed",
  "permissions.changed",
  "settings.changed",
  "error.logged",
] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const WEBHOOK_EVENT_LABELS: Record<WebhookEvent, string> = {
  "application.submitted": "Application submitted",
  "application.accepted": "Application accepted",
  "application.denied": "Application denied",
  "member.joined": "Member joined",
  "roster.member_added": "Roster member added",
  "roster.member_removed": "Roster member removed",
  "permissions.changed": "Permission changed",
  "settings.changed": "Settings changed",
  "error.logged": "Error logged (high/critical)",
};

export type Webhook = {
  id: number;
  name: string;
  url: string;
  events: WebhookEvent[];
  enabled: boolean;
  createdBy: number | null;
  createdAt: string;
  updatedAt: string;
};
