"use client";

// A Discord-style embed preview: a colored left bar, title, description, and
// inline/stacked fields. Used in the create/edit form so admins see roughly
// what will be posted to Discord.

type PreviewField = { name: string; value: string; inline?: boolean };

type WebhookEmbedPreviewProps = {
  title: string;
  description?: string;
  color?: number;
  fields?: PreviewField[];
  footer?: string;
};

// Discord brand color, matching discord-webhook.ts's default accent.
const DEFAULT_COLOR = 0x5865f2;

function hexFromColor(color: number): string {
  return `#${color.toString(16).padStart(6, "0")}`;
}

export function WebhookEmbedPreview({
  title,
  description,
  color,
  fields,
  footer,
}: WebhookEmbedPreviewProps) {
  const accent = hexFromColor(color ?? DEFAULT_COLOR);

  return (
    <div className="rounded-lg bg-[#2b2d31] p-3">
      <div
        className="rounded-md border-l-4 bg-[#313338] px-4 py-3"
        style={{ borderColor: accent }}
      >
        <p className="font-semibold text-white">
          {title || "Embed title"}
        </p>
        {description ? (
          <p className="mt-1 whitespace-pre-line text-sm text-zinc-300">
            {description}
          </p>
        ) : null}

        {fields && fields.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {fields.map((field, index) => (
              <div
                key={`${field.name}-${index}`}
                className={field.inline ? "min-w-[8rem] flex-1" : "w-full"}
              >
                <p className="text-xs font-semibold text-zinc-200">
                  {field.name}
                </p>
                <p className="text-sm text-zinc-400">{field.value}</p>
              </div>
            ))}
          </div>
        ) : null}

        {footer ? (
          <p className="mt-3 text-xs text-zinc-500">{footer}</p>
        ) : null}
      </div>
    </div>
  );
}
