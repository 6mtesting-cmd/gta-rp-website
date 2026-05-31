// Shared contract for the Discord webhooks feature. A webhook subscribes to one
// or more event keys; when an event fires, every enabled webhook subscribed to
// it receives a Discord-compatible embed payload.

export const WEBHOOK_EVENTS = [
  "application.submitted",
  "application.accepted",
  "application.denied",
] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const WEBHOOK_EVENT_LABELS: Record<WebhookEvent, string> = {
  "application.submitted": "Application submitted",
  "application.accepted": "Application accepted",
  "application.denied": "Application denied",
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
