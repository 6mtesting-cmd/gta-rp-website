import { cn } from "@/lib/cn";

type PageSectionProps = {
  children: React.ReactNode;
  className?: string;
};

export function PageSection({ children, className }: PageSectionProps) {
  return (
    <section className={cn("border-t border-border bg-background", className)}>
      {children}
    </section>
  );
}
