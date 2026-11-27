import { Users } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  fillPercent,
  isAlmostFull,
  isFull,
  registrationState,
  seatsLeft,
  type RegistrationState,
} from "@/lib/events";
import type { EventRow } from "@/types/database";

type EventLike = Pick<EventRow, "quota" | "registered_count" | "status" | "starts_at" | "registration_deadline">;

export function seatsInfo(event: EventLike, now?: number) {
  const state = registrationState(event, now);
  const left = seatsLeft(event);
  const labels: Record<RegistrationState, string> = {
    open: isAlmostFull(event) ? `Sisa ${left} kursi lagi` : `${left} kursi tersisa`,
    full: "Kuota penuh",
    closed: "Pendaftaran ditutup",
    past: "Sudah berlangsung",
    unavailable: "Tidak tersedia",
  };
  const tone =
    state === "open" ? (isAlmostFull(event) ? "warning" : "success") : state === "full" ? "full" : "muted";
  return { state, left, label: labels[state], tone } as const;
}

const toneClass = {
  success: "bg-success-soft text-success-strong",
  warning: "bg-cta-soft text-[#B4480C]",
  full: "bg-muted text-muted-foreground",
  muted: "bg-muted text-muted-foreground",
} as const;

/** Pil kecil: "12 kursi tersisa" (hijau), "Sisa 2 kursi lagi" (oranye), "Kuota penuh" (abu). */
export function SeatsPill({ event, className, now }: { event: EventLike; className?: string; now?: number }) {
  const { label, tone } = seatsInfo(event, now);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        toneClass[tone],
        className,
      )}
    >
      <Users className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Progress bar kuota: "14 dari 20 kursi terisi". Tidak bergantung waktu, aman di-cache. */
export function QuotaBar({
  event,
  className,
}: {
  event: Pick<EventRow, "quota" | "registered_count">;
  className?: string;
}) {
  const percent = fillPercent(event);
  const barColor = isFull(event) ? "bg-navy-300" : isAlmostFull(event) ? "bg-cta" : "bg-success";
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold text-foreground">
          {event.registered_count} dari {event.quota} kursi terisi
        </span>
        <span className="text-muted-foreground">{percent}%</span>
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={event.quota}
        aria-valuenow={event.registered_count}
        aria-label="Keterisian kuota"
      >
        <div className={cn("h-full rounded-full transition-[width]", barColor)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
