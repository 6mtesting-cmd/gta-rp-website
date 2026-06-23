"use client";

import { cn } from "@/lib/cn";

type CosmeticPickerItem<T extends string> = {
  id: T;
  label: string;
  description: string;
};

type ProfileCosmeticPickerProps<T extends string> = {
  label: string;
  description: string;
  items: ReadonlyArray<CosmeticPickerItem<T>>;
  selectedId: T;
  onSelect: (id: T) => void;
};

export function ProfileCosmeticPicker<T extends string>({
  label,
  description,
  items,
  selectedId,
  onSelect,
}: ProfileCosmeticPickerProps<T>) {
  return (
    <div className="block">
      <span className="text-sm font-medium text-zinc-300">{label}</span>
      <p className="mt-1 text-xs text-zinc-500">{description}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const selected = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                "rounded-xl border px-3 py-3 text-left transition",
                selected
                  ? "border-violet-500/50 bg-violet-500/10"
                  : "border-border bg-white/[0.03] hover:bg-white/[0.05]",
              )}
            >
              <span
                className={cn(
                  "text-sm font-medium",
                  selected ? "text-white" : "text-zinc-200",
                )}
              >
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                {item.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
