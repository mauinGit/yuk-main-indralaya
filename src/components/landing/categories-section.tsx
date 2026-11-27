import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import { Skeleton } from "@/components/ui/skeleton";
import { CoverImage } from "@/components/events/cover-image";
import { CACHE_TAGS, getActiveCategories } from "@/lib/data/public";
import { SectionHeading } from "./section-heading";

async function CategoryGrid() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.categories);

  const categories = await getActiveCategories();

  if (categories.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-dashed bg-surface p-8 text-center text-muted-foreground">
        Daftar kegiatan sedang disiapkan pengurus. Cek lagi sebentar lagi, ya.
      </p>
    );
  }

  return (
    <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((category, index) => (
        <li key={category.id}>
          <Link
            href={`/kegiatan?kategori=${category.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all outline-none hover:-translate-y-0.5 hover:border-navy-200 hover:shadow-lg hover:shadow-navy-900/5 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
              <CoverImage
                src={category.image_url}
                alt={category.name}
                color={category.color}
                category={category.slug}
                sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                priority={index < 2}
                className="transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-xl font-bold text-foreground group-hover:text-navy-600">{category.name}</h3>
              {category.description && (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{category.description}</p>
              )}
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-navy-600 group-hover:text-cta">
                Lihat jadwal
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CategoryGridSkeleton() {
  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CategoriesSection() {
  return (
    <section id="kegiatan-kami" className="scroll-mt-20 py-16 sm:py-20" aria-labelledby="kegiatan-title">
      <div className="container-page">
        <SectionHeading
          id="kegiatan-title"
          eyebrow="Kegiatan kami"
          title="Pilih kegiatan yang kamu suka"
        />
        <Suspense fallback={<CategoryGridSkeleton />}>
          <CategoryGrid />
        </Suspense>
      </div>
    </section>
  );
}
