"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/cn";

const PREVIEW_COUNT = 4;

const OVERFLOW_LINE = /^Plus \d+ more improvement/i;

function dedupeItems(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed || OVERFLOW_LINE.test(trimmed)) continue;
    const key = trimmed.toLowerCase().replace(/\.$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

export function dedupeDeployItems(items: string[]): string[] {
  return dedupeItems(items);
}

type DeployUpdateBodyProps = {
  items: string[];
  className?: string;
};

export function DeployUpdateBody({ items, className }: DeployUpdateBodyProps) {
  const [expanded, setExpanded] = useState(false);
  const changes = useMemo(() => dedupeItems(items), [items]);
  const hiddenCount = Math.max(0, changes.length - PREVIEW_COUNT);
  const visible = expanded ? changes : changes.slice(0, PREVIEW_COUNT);

  if (changes.length === 0) {
    return (
      <p className={cn("text-sm leading-relaxed text-zinc-300", className)}>
        Minor fixes and improvements.
      </p>
    );
  }

  return (
    <div className={className}>
      <ul className="space-y-2">
        {visible.map((item) => (
          <li
            key={item}
            className="flex gap-2 text-sm leading-relaxed text-zinc-300"
          >
            <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="mt-3 text-sm font-medium text-violet-300 transition hover:text-violet-200"
        >
          {expanded
            ? "Show less"
            : `Show all ${changes.length} change${changes.length === 1 ? "" : "s"}`}
        </button>
      ) : null}
    </div>
  );
}
