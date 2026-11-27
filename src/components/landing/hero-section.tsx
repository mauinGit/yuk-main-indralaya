import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { CACHE_TAGS, getActiveCategories } from "@/lib/data/public";
import { HeroCarousel } from "./hero-carousel";

/** Hero carousel berisi jenis kegiatan (kategori aktif); kalau kosong, hero statis. */
export async function HeroSection() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.categories);

  const categories = await getActiveCategories();
  if (categories.length === 0) return <StaticHero />;

  return (
    <section className="container-page pt-6 pb-12 sm:pt-8 sm:pb-16">
      <h1 className="sr-only">
        {siteConfig.name}: {siteConfig.tagline}
      </h1>
      <HeroCarousel
        slides={categories.map((c) => ({
          id: c.id,
          href: `/kegiatan?kategori=${c.slug}`,
          name: c.name,
          imageUrl: c.image_url,
          slug: c.slug,
          color: c.color,
        }))}
      />
    </section>
  );
}

function StaticHero() {
  return (
    <section className="container-page pt-6 pb-12 sm:pt-8 sm:pb-16">
      <div className="relative overflow-hidden rounded-3xl bg-navy-600 px-6 py-14 text-white sm:px-12 sm:py-20">
        <span className="absolute -top-24 -right-20 size-72 rounded-full bg-cta/90" aria-hidden="true" />
        <span className="absolute -right-10 -bottom-28 size-64 rounded-full bg-success/80" aria-hidden="true" />
        <div className="relative max-w-xl">
          <h1 className="text-3xl leading-tight font-extrabold sm:text-5xl">{siteConfig.name}</h1>
          <p className="mt-4 text-base text-navy-100 sm:text-lg">Kegiatan berikutnya segera diumumkan.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="cta" size="lg">
              <Link href="/daftar">Daftar akun</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <section className="container-page pt-6 pb-12 sm:pt-8 sm:pb-16">
      <Skeleton className="aspect-[4/5] w-full rounded-3xl sm:aspect-[16/10] lg:aspect-[21/9]" />
    </section>
  );
}
