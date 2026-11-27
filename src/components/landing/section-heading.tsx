import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id?: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  className?: string;
  align?: "left" | "center";
};

export function SectionHeading({ id, eyebrow, title, description, className, align = "left" }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <p className="text-sm font-semibold text-cta">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-2xl leading-tight font-extrabold text-navy-600 sm:text-3xl">
        {title}
      </h2>
      {description && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}
