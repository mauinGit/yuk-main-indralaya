import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { CoverImage } from "@/components/events/cover-image";
import { CancelRegistrationButton } from "@/components/events/registration-buttons";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import type { MyRegistration } from "@/lib/backend/types";
import { cancellationDeadline, formatDate, formatTimeRange } from "@/lib/datetime";
import { eventCover, registrationLabel } from "@/lib/events";

/** Satu baris kegiatan di "Kegiatan saya". */
export function RegistrationItem({ reg, now, showCancel }: { reg: MyRegistration; now: number; showCancel?: boolean }) {
  const { event } = reg;
  const status = registrationLabel(reg, event, now);
  const canCancel =
    showCancel &&
    reg.status === "registered" &&
    event.status === "published" &&
    now < cancellationDeadline(event.starts_at).getTime();
  const linkable = event.status === "published";

  const title = linkable ? (
    <Link href={`/kegiatan/${event.slug}`} className="hover:text-navy-600 hover:underline">
      {event.title}
    </Link>
  ) : (
    event.title
  );

  return (
    <li className="flex gap-3 rounded-2xl border bg-white p-3 sm:gap-4 sm:p-4">
      <div className="relative hidden aspect-square w-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:block">
        <CoverImage
          src={eventCover(event)}
          alt=""
          color={event.category?.color}
          category={event.category?.slug}
          sizes="80px"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        </div>
        <h3 className="mt-1.5 line-clamp-2 font-bold text-foreground">{title}</h3>
        <ul className="mt-1.5 space-y-1 text-sm text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            {formatDate(event.starts_at)} · {formatTimeRange(event.starts_at, event.ends_at)}
          </li>
          <li className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{event.location}</span>
          </li>
        </ul>
        {showCancel && reg.status === "registered" && event.status === "published" && !canCancel && (
          <p className="mt-2 text-xs text-muted-foreground">Batas pembatalan (H-1) sudah lewat.</p>
        )}
      </div>
      {canCancel && (
        <div className="shrink-0 self-center">
          <CancelRegistrationButton eventId={event.id} eventTitle={event.title} size="sm" />
        </div>
      )}
    </li>
  );
}
