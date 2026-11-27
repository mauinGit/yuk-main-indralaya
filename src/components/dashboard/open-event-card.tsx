import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/events/cover-image";
import { JoinButton } from "@/components/events/registration-buttons";
import { SeatsPill, seatsInfo } from "@/components/events/seats-status";
import type { PublicEvent } from "@/lib/data/types";
import { formatDateTime } from "@/lib/datetime";
import { eventCover, formatPrice } from "@/lib/events";

/** Kartu ringkas kegiatan yang dibuka, dengan tombol ikut langsung. */
export function OpenEventCard({ event, now, canJoin }: { event: PublicEvent; now: number; canJoin: boolean }) {
  const { state } = seatsInfo(event, now);
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border bg-white">
      <Link href={`/kegiatan/${event.slug}`} className="group relative block aspect-[16/8] overflow-hidden bg-muted">
        <CoverImage
          src={eventCover(event)}
          alt={event.title}
          color={event.category?.color}
          category={event.category?.slug}
          sizes="(min-width: 640px) 320px, 100vw"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/kegiatan/${event.slug}`} className="mt-1 line-clamp-2 font-bold hover:text-navy-600">
          {event.title}
        </Link>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {formatDateTime(event.starts_at)}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-navy-600">{formatPrice(event)}</span>
          <SeatsPill event={event} now={now} />
        </div>
        <div className="mt-4">
          {state === "open" && canJoin ? (
            <JoinButton eventId={event.id} size="default" />
          ) : state === "open" ? (
            <Button asChild variant="cta" className="w-full">
              <Link href="/dashboard/profil">Lengkapi profil untuk ikut</Link>
            </Button>
          ) : (
            <Button variant="secondary" className="w-full" disabled>
              {state === "full" ? "Kuota penuh" : "Pendaftaran ditutup"}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
