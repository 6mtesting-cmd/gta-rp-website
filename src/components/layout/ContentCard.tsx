import { cn } from "@/lib/cn";

type ContentCardProps = {
  children: React.ReactNode;
  className?: string;
};

export function ContentCard({ children, className }: ContentCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-6 sm:p-8",
        className,
      )}
    >
      {children}
    </div>
  );
}
