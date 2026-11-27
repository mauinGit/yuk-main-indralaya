import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function AdminPageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-sm text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-2xl font-extrabold text-navy-600 sm:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  highlight?: boolean;
}) {
  return (
    <div className={cn("rounded-2xl border p-5", highlight ? "border-navy-600 bg-navy-600 text-white" : "bg-white")}>
      <div className="flex items-center justify-between">
        <p className={cn("text-sm", highlight ? "text-navy-100" : "text-muted-foreground")}>{label}</p>
        <Icon className={cn("size-5", highlight ? "text-navy-200" : "text-navy-300")} aria-hidden="true" />
      </div>
      <p className={cn("mt-2 text-3xl font-extrabold tracking-tight", highlight ? "text-white" : "text-navy-600")}>{value}</p>
      {hint && <p className={cn("mt-1 text-xs", highlight ? "text-navy-100" : "text-muted-foreground")}>{hint}</p>}
    </div>
  );
}

/** Kartu putih untuk membungkus tabel/form di admin. */
export function Panel({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-white", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          {title && <h2 className="font-bold text-navy-600">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminPageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div>
      <Skeleton className="mb-2 h-8 w-56" />
      <Skeleton className="mb-6 h-4 w-80" />
      <div className="rounded-2xl border bg-white p-5">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="mb-3 h-10 w-full last:mb-0" />
        ))}
      </div>
    </div>
  );
}
