import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/events";

const toneClass: Record<StatusTone, string> = {
  success: "bg-success-soft text-success-strong ring-success/25",
  warning: "bg-warning-soft text-warning ring-amber-300/50",
  danger: "bg-destructive/8 text-destructive ring-destructive/20",
  muted: "bg-muted text-muted-foreground ring-border",
  info: "bg-navy-50 text-navy-600 ring-navy-200",
};

/** Badge status kecil dengan warna yang konsisten di seluruh aplikasi. */
export function StatusBadge({ tone, children, className }: { tone: StatusTone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        toneClass[tone],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}
