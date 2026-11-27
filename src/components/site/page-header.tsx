import type { ReactNode } from "react";

/** Judul halaman dengan latar abu muda, dipakai di halaman publik selain beranda. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="border-b bg-surface">
      <div className="container-page py-8 sm:py-12">
        {eyebrow && <p className="text-sm font-semibold text-cta">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl leading-tight font-extrabold text-navy-600 sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-base text-muted-foreground">{description}</p>}
        {children}
      </div>
    </div>
  );
}
