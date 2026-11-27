import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatDate, formatTimeRange } from "@/lib/datetime";
import { eventCover, formatPrice } from "@/lib/events";
import type { PublicEvent } from "@/lib/data/types";
import { Skeleton } from "@/components/ui/skeleton";
import { CoverImage } from "./cover-image";
import { SeatsPill } from "./seats-status";

export function EventCard({ event, priority }: { event: PublicEvent; priority?: boolean }) {
  return (
    <Link
      href={`/kegiatan/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-all outline-none hover:-translate-y-0.5 hover:border-navy-200 hover:shadow-lg hover:shadow-navy-900/5 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <CoverImage
          src={eventCover(event)}
          alt={event.title}
          color={event.category?.color}
          category={event.category?.slug}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
          priority={priority}
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <h3 className="line-clamp-2 text-lg leading-snug font-bold text-foreground group-hover:text-navy-600">
          {event.title}
        </h3>
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-navy-400" aria-hidden="true" />
            {formatDate(event.starts_at)}
          </li>
          <li className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-navy-400" aria-hidden="true" />
            {formatTimeRange(event.starts_at, event.ends_at)}
          </li>
          <li className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-navy-400" aria-hidden="true" />
            <span className="line-clamp-1">{event.location}</span>
          </li>
        </ul>
        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
          <span className="text-sm font-bold text-navy-600">{formatPrice(event)}</span>
          <SeatsPill event={event} />
        </div>
      </div>
    </Link>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-4 w-3/4" />
        <div className="flex justify-between border-t pt-3">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}
