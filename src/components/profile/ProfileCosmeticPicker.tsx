"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type CosmeticPickerItem<T extends string> = {
  id: T;
  label: string;
  description: string;
  locked?: boolean;
  unlockHint?: string;
};

type ProfileCosmeticPickerProps<T extends string> = {
  label: string;
  description: string;
  items: ReadonlyArray<CosmeticPickerItem<T>>;
  selectedId: T;
  onSelect: (id: T) => void;
  previewLabel?: string;
  renderPreview?: (id: T, selected: boolean) => ReactNode;
};

export function ProfileCosmeticPicker<T extends string>({
  label,
  description,
  items,
  selectedId,
  onSelect,
  previewLabel = "Preview",
  renderPreview,
}: ProfileCosmeticPickerProps<T>) {
  return (
    <div className="block">
      <span className="text-sm font-medium text-zinc-300">{label}</span>
      <p className="mt-1 text-xs text-zinc-500">{description}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const selected = item.id === selectedId;
          const locked = Boolean(item.locked);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!locked) onSelect(item.id);
              }}
              aria-pressed={selected}
              aria-disabled={locked}
              disabled={locked}
              className={cn(
                "rounded-xl border px-3 py-3 text-left transition",
                locked
                  ? "cursor-not-allowed border-border/70 bg-white/[0.02] opacity-60"
                  : selected
                    ? "border-violet-500/50 bg-violet-500/10 ring-1 ring-violet-500/30"
                    : "border-border bg-white/[0.03] hover:bg-white/[0.05]",
              )}
            >
              {renderPreview ? (
                <div className="mb-2 flex items-center justify-between gap-2">
                  {renderPreview(item.id, selected)}
                  <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    {locked ? "Locked" : previewLabel}
                  </span>
                </div>
              ) : null}
              <span
                className={cn(
                  "text-sm font-medium",
                  selected ? "text-white" : "text-zinc-200",
                )}
              >
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                {locked ? item.unlockHint ?? item.description : item.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
