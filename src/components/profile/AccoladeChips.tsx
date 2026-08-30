import { cn } from "@/lib/cn";
import { isFounderExclusiveAccolade } from "@/lib/manual-accolades";

type AccoladeChipsProps = {
  labels: string[] | undefined;
  hidden?: boolean;
  limit?: number;
  className?: string;
};

export function AccoladeChips({
  labels,
  hidden = false,
  limit = 2,
  className,
}: AccoladeChipsProps) {
  if (hidden || !labels || labels.length === 0) return null;

  const visible = labels.slice(0, limit);
  const extra = labels.length - visible.length;

  return (
    <ul className={cn("mt-1.5 flex flex-wrap gap-1", className)}>
      {visible.map((label) => (
        <li
          key={label}
          className={cn(
            "rounded-full border px-1.5 py-0.5 text-[10px] font-medium",
            isFounderExclusiveAccolade(label)
              ? "border-amber-400/30 bg-amber-500/10 text-amber-200"
              : "border-cyan-500/25 bg-cyan-500/10 text-cyan-200",
          )}
        >
          {label}
        </li>
      ))}
      {extra > 0 ? (
        <li className="rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
          +{extra}
        </li>
      ) : null}
    </ul>
  );
}
