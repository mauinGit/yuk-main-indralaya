import Image from "next/image";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";

type CoverImageProps = {
  src: string | null | undefined;
  alt: string;
  /** Warna kategori untuk fallback. */
  color?: string | null;
  /** Slug/nama kategori untuk memilih ikon fallback. */
  category?: string | null;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/**
 * Foto kegiatan/kategori yang mengisi wadahnya (wadah harus `relative` + punya ukuran).
 * Kalau belum ada foto, tampil blok warna kategori dengan ikon — tetap rapi.
 */
export function CoverImage({ src, alt, color, category, sizes, priority, className }: CoverImageProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={src.startsWith("data:")}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("absolute inset-0 grid place-items-center overflow-hidden", className)}
      style={{ backgroundColor: color ?? "#06415F" }}
    >
      <span className="absolute -top-1/4 -right-1/6 aspect-square w-3/4 rounded-full bg-white/10" />
      <span className="absolute -bottom-1/3 -left-1/6 aspect-square w-2/3 rounded-full bg-black/10" />
      <CategoryIcon
        category={category}
        className="relative size-1/4 max-h-20 max-w-20 text-white/90"
        strokeWidth={1.5}
      />
    </div>
  );
}
