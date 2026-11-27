import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  Hourglass,
  MapPin,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { CoverImage } from "@/components/events/cover-image";
import { JoinPanel, JoinPanelSkeleton } from "@/components/events/join-panel";
import { QuotaBar } from "@/components/events/seats-status";
import { getEventBySlug } from "@/lib/data/public";
import { formatDate, formatDateTime, formatTimeRange } from "@/lib/datetime";
import { eventCover, eventDescription, formatPrice } from "@/lib/events";

export async function generateMetadata({ params }: PageProps<"/kegiatan/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Kegiatan tidak ditemukan" };
  const description = `${formatDateTime(event.starts_at)} WIB · ${event.location}`;
  return {
    title: event.title,
    description,
    openGraph: {
      title: event.title,
      description,
      images: eventCover(event) && !eventCover(event)!.endsWith(".svg") ? [eventCover(event)!] : undefined,
    },
  };
}

export default function EventDetailPage({ params }: PageProps<"/kegiatan/[slug]">) {
  return (
    <Suspense fallback={<EventDetailSkeleton />}>
      <EventDetail params={params} />
    </Suspense>
  );
}

function MetaRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-600">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-[15px] font-semibold text-foreground">{children}</dd>
      </div>
    </div>
  );
}

async function EventDetail({ params }: Pick<PageProps<"/kegiatan/[slug]">, "params">) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  return (
    <>
      <div className="container-page pt-5 pb-10 sm:pt-8 lg:pb-16">
        <Breadcrumb className="mb-5">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">Beranda</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/kegiatan">Kegiatan</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem className="hidden min-w-0 sm:inline-flex">
              <BreadcrumbPage className="truncate">{event.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
          {/* Kolom utama: cover, judul, info */}
          <div className="min-w-0">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-muted sm:rounded-3xl">
              <CoverImage
                src={eventCover(event)}
                alt={event.title}
                color={event.category?.color}
                category={event.category?.slug}
                sizes="(min-width: 1024px) 760px, 100vw"
                priority
              />
            </div>

            <h1 className="mt-6 text-2xl leading-tight font-extrabold text-navy-600 sm:text-4xl">{event.title}</h1>

            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              <MetaRow icon={CalendarDays} label="Tanggal">
                {formatDate(event.starts_at)}
              </MetaRow>
              <MetaRow icon={Clock} label="Jam">
                {formatTimeRange(event.starts_at, event.ends_at)}
              </MetaRow>
              <MetaRow icon={MapPin} label="Lokasi">
                <span className="block">{event.location}</span>
                {event.maps_url && (
                  <a
                    href={event.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-cta hover:underline"
                  >
                    Buka di Google Maps
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </MetaRow>
              <MetaRow icon={UserRound} label="Tutor / PIC">
                {event.pic_name}
              </MetaRow>
            </dl>
          </div>

          {/* Kartu pendaftaran: di HP muncul setelah info, di desktop menempel di kanan */}
          <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Biaya</p>
                  <p className="mt-0.5 text-2xl font-extrabold text-navy-600">{formatPrice(event)}</p>
                </div>
                <Wallet className="size-6 text-navy-300" aria-hidden="true" />
              </div>
              {event.price_type === "donasi" && (
                <p className="mt-1 text-xs text-muted-foreground">Seikhlasnya, untuk kas kegiatan.</p>
              )}

              <Separator className="my-5" />
              <QuotaBar event={event} />

              <div className="mt-5">
                <Suspense fallback={<JoinPanelSkeleton />}>
                  <JoinPanel event={event} />
                </Suspense>
              </div>

              <Separator className="my-5" />
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li className="flex gap-2.5">
                  <Hourglass className="mt-0.5 size-4 shrink-0 text-navy-400" aria-hidden="true" />
                  <span>
                    Batas daftar:{" "}
                    <span className="font-semibold text-foreground">
                      {formatDateTime(event.registration_deadline)}
                    </span>
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-navy-400" aria-hidden="true" />
                  <span>Berhalangan? Batalkan dari dashboard paling lambat H-1.</span>
                </li>
              </ul>
            </div>
          </aside>

          {/* Deskripsi */}
          <section className="min-w-0 lg:col-start-1" aria-labelledby="tentang-kegiatan">
            <Separator className="mb-8 lg:hidden" />
            <h2 id="tentang-kegiatan" className="text-xl font-bold text-navy-600">
              Tentang kegiatan
            </h2>
            <div className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-foreground/85">
              {eventDescription(event) || "Detail kegiatan akan segera dilengkapi pengurus."}
            </div>
          </section>
        </div>
      </div>

      {/* Bar bawah di HP supaya tombol ikut selalu terjangkau (berhenti di atas footer) */}
      <div className="sticky bottom-0 z-30 border-t bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(3,32,47,0.06)] backdrop-blur lg:hidden">
        <Suspense fallback={<JoinPanelSkeleton compact />}>
          <JoinPanel event={event} compact />
        </Suspense>
      </div>
    </>
  );
}

function EventDetailSkeleton() {
  return (
    <div className="container-page pt-5 pb-16 sm:pt-8">
      <Skeleton className="mb-5 h-4 w-48" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div>
          <Skeleton className="aspect-[16/9] w-full rounded-2xl sm:rounded-3xl" />
          <Skeleton className="mt-6 h-6 w-28 rounded-full" />
          <Skeleton className="mt-3 h-9 w-3/4" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}
