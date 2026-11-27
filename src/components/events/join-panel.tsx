import Link from "next/link";
import { connection } from "next/server";
import { CircleCheck, LogIn, UserPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentProfile } from "@/lib/auth";
import { getMyActiveRegistration } from "@/lib/data/member";
import type { PublicEvent } from "@/lib/data/types";
import { cancellationDeadline, currentTimestamp } from "@/lib/datetime";
import { CancelRegistrationButton, JoinButton } from "./registration-buttons";
import { SeatsPill, seatsInfo } from "./seats-status";

/**
 * Tombol "Ikut kegiatan" + status kuota. Bergantung pada waktu sekarang dan
 * sesi login, jadi selalu dirender per request (di dalam <Suspense>).
 */
export async function JoinPanel({ event, compact = false }: { event: PublicEvent; compact?: boolean }) {
  await connection();
  const profile = await getCurrentProfile();
  const registration = profile ? await getMyActiveRegistration(event.id) : null;
  const now = currentTimestamp();
  const { state } = seatsInfo(event, now);
  const size = compact ? "default" : "lg";

  let action: React.ReactNode;
  let note: string | null = null;

  if (registration) {
    const canCancel = now < cancellationDeadline(event.starts_at).getTime();
    action = (
      <div className={compact ? "flex items-center gap-2" : "space-y-3"}>
        <div className="flex flex-1 items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm font-semibold text-success-strong">
          <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
          Kamu sudah terdaftar
        </div>
        {canCancel && (
          <CancelRegistrationButton
            eventId={event.id}
            eventTitle={event.title}
            size={compact ? "default" : "lg"}
            className={compact ? undefined : "w-full"}
          />
        )}
      </div>
    );
    note = canCancel
      ? "Jadwal ini sudah tersimpan di dashboard-mu."
      : "Batas pembatalan (H-1) sudah lewat. Kabari pengurus kalau berhalangan.";
  } else if (state === "open" && !profile) {
    const next = `/kegiatan/${event.slug}`;
    action = (
      <Button asChild variant="cta" size={size} className="w-full">
        <Link href={`/masuk?next=${encodeURIComponent(next)}`}>
          <LogIn data-icon="inline-start" />
          Ikut kegiatan
        </Link>
      </Button>
    );
    note = "Masuk atau daftar akun dulu. Setelah itu kamu kembali ke halaman ini.";
  } else if (state === "open" && profile && !profile.whatsapp) {
    action = (
      <Button asChild variant="cta" size={size} className="w-full">
        <Link href="/dashboard/profil">
          <UserPen data-icon="inline-start" />
          Lengkapi profil dulu
        </Link>
      </Button>
    );
    note = "Nomor WhatsApp dibutuhkan pengurus untuk menghubungi peserta.";
  } else if (state === "open") {
    action = <JoinButton eventId={event.id} size={size} />;
    note = "Bisa dibatalkan dari dashboard sampai H-1.";
  } else {
    const labels = {
      full: "Kuota penuh",
      closed: "Pendaftaran ditutup",
      past: "Kegiatan sudah berlangsung",
      unavailable: "Tidak tersedia",
    } as const;
    action = (
      <Button variant="secondary" size={size} className="w-full" disabled>
        {labels[state]}
      </Button>
    );
    if (state === "full") note = "Semua kursi sudah terisi. Pantau terus, mungkin ada peserta yang batal.";
  }

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        {!registration && <SeatsPill event={event} now={now} className="shrink-0" />}
        <div className="flex-1">{action}</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!registration && <SeatsPill event={event} now={now} />}
      {action}
      {note && <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );
}

export function JoinPanelSkeleton({ compact = false }: { compact?: boolean }) {
  if (compact) return <Skeleton className="h-10 w-full rounded-lg" />;
  return (
    <div className="space-y-3">
      <Skeleton className="h-6 w-32 rounded-full" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}
