import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarX2 } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { EventCard, EventCardSkeleton } from "@/components/events/event-card";
import { PageHeader } from "@/components/site/page-header";
import { CACHE_TAGS, getActiveCategories, getUpcomingEvents } from "@/lib/data/public";
import type { PublicEvent } from "@/lib/data/types";
import { formatMonthYear } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Jadwal kegiatan",
  description: "Semua kegiatan Yuk Main Indralaya yang akan datang: painting, memanah, merajut, English club, dan event khusus.",
};

export default function KegiatanPage({ searchParams }: PageProps<"/kegiatan">) {
  return (
    <>
      <PageHeader
        eyebrow="Jadwal"
        title="Kegiatan yang akan datang"
        description="Pilih kegiatan, cek sisa kuota, lalu klik ikut. Semua waktu dalam WIB."
      />
      <div className="container-page py-8 sm:py-10">
        <Suspense fallback={<EventListSkeleton />}>
          <EventList searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function EventList({ searchParams }: Pick<PageProps<"/kegiatan">, "searchParams">) {
  const { kategori } = await searchParams;
  return <CachedEventList categorySlug={typeof kategori === "string" ? kategori : undefined} />;
}

function groupByMonth(events: PublicEvent[]) {
  const groups = new Map<string, PublicEvent[]>();
  for (const event of events) {
    const key = formatMonthYear(event.starts_at);
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return [...groups.entries()];
}

async function CachedEventList({ categorySlug }: { categorySlug?: string }) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.events, CACHE_TAGS.categories);

  const categories = await getActiveCategories();
  const active = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;
  const events = categorySlug && !active ? [] : await getUpcomingEvents(active?.slug);

  return (
    <>
      <nav aria-label="Filter kategori" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          <FilterChip href="/kegiatan" active={!categorySlug} label="Semua" />
          {categories.map((c) => (
            <FilterChip
              key={c.id}
              href={`/kegiatan?kategori=${c.slug}`}
              active={c.slug === categorySlug}
              label={c.name}
              color={c.color}
            />
          ))}
        </ul>
      </nav>

      {active?.schedule_note && (
        <p className="mt-4 text-sm text-muted-foreground">
          Jadwal rutin {active.name}: <span className="font-semibold text-navy-600">{active.schedule_note}</span>
        </p>
      )}

      {events.length === 0 ? (
        <Empty className="mt-8 rounded-2xl border border-dashed bg-surface py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarX2 />
            </EmptyMedia>
            <EmptyTitle>
              {categorySlug && !active ? "Kategori tidak ditemukan" : "Belum ada kegiatan yang dibuka"}
            </EmptyTitle>
            <EmptyDescription>
              {categorySlug && !active
                ? "Kategori ini mungkin sudah tidak aktif. Lihat kegiatan lain yang tersedia."
                : active
                  ? `Sesi ${active.name} berikutnya sedang disiapkan pengurus. Cek lagi nanti, ya.`
                  : "Jadwal berikutnya sedang disiapkan pengurus. Cek lagi nanti, ya."}
            </EmptyDescription>
          </EmptyHeader>
          {categorySlug && (
            <EmptyContent>
              <Button asChild variant="outline">
                <Link href="/kegiatan">Lihat semua kegiatan</Link>
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="mt-8 space-y-10">
          {groupByMonth(events).map(([month, items], groupIndex) => (
            <section key={month} aria-labelledby={`bulan-${groupIndex}`}>
              <h2 id={`bulan-${groupIndex}`} className="mb-4 flex items-center gap-3 text-lg font-bold text-navy-600">
                {month}
                <span className="text-sm font-medium text-muted-foreground">{items.length} kegiatan</span>
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((event, i) => (
                  <EventCard key={event.id} event={event} priority={groupIndex === 0 && i < 3} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function FilterChip({ href, active, label, color }: { href: string; active: boolean; label: string; color?: string }) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "page" : undefined}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          active
            ? "border-navy-600 bg-navy-600 text-white"
            : "bg-white text-navy-700 hover:border-navy-200 hover:bg-navy-50",
        )}
      >
        {color && (
          <span
            className={cn("size-2 rounded-full", active && "ring-2 ring-white/60")}
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
        )}
        {label}
      </Link>
    </li>
  );
}

function EventListSkeleton() {
  return (
    <>
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-28 rounded-full" />
        ))}
      </div>
      <Skeleton className="mt-8 mb-4 h-6 w-40" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <EventCardSkeleton key={i} />
        ))}
      </div>
    </>
  );
}
