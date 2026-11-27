import { cn } from "@/lib/utils";

type CategoryBadgeProps = {
  name: string | null | undefined;
  color: string | null | undefined;
  className?: string;
  /** "solid" untuk di atas foto, "soft" untuk di atas latar putih. */
  variant?: "solid" | "soft";
};

export function CategoryBadge({ name, color, className, variant = "soft" }: CategoryBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        variant === "solid"
          ? "bg-white/95 text-navy-700 shadow-sm"
          : "border border-border bg-white text-navy-700",
        className,
      )}
    >
      <span className="size-2 rounded-full" style={{ backgroundColor: color ?? "#06415F" }} aria-hidden="true" />
      {name ?? "Kegiatan"}
    </span>
  );
}
