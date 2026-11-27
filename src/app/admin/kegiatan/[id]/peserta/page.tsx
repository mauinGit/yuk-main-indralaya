import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { ParticipantsTable } from "@/components/admin/participants-table";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { currentTimestamp, formatDateTime, formatShortDate, formatTime, toWibParts } from "@/lib/datetime";
import { eventStatusLabel } from "@/lib/events";

export const metadata: Metadata = { title: "Peserta kegiatan" };

export default function ParticipantsPage({ params }: PageProps<"/admin/kegiatan/[id]/peserta">) {
  return (
    <Suspense fallback={<AdminPageSkeleton rows={8} />}>
      <Participants params={params} />
    </Suspense>
  );
}

async function Participants({ params }: Pick<PageProps<"/admin/kegiatan/[id]/peserta">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const [event, participants] = await Promise.all([backend().adminGetEvent(id), backend().adminListParticipants(id)]);
  if (!event) notFound();
  const status = eventStatusLabel[event.status];
  // Absensi baru masuk akal setelah kegiatan dimulai.
  const canAttend = new Date(event.starts_at).getTime() <= currentTimestamp() || event.status === "selesai";

  return (
    <>
      <AdminPageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Link href="/admin/kegiatan" className="hover:underline">Kegiatan</Link> /
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          </span>
        }
        title={`Peserta: ${event.title}`}
        description={`${formatDateTime(event.starts_at)} WIB · ${event.location} · Kuota ${event.registered_count}/${event.quota}`}
        actions={
          <Button asChild variant="outline">
            <Link href={`/admin/kegiatan/${event.id}`}>
              <Pencil data-icon="inline-start" /> Edit kegiatan
            </Link>
          </Button>
        }
      />
      {!canAttend && (
        <p className="mb-4 rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-700">
          Checkbox absensi aktif mulai hari-H, saat kegiatan sudah dimulai.
        </p>
      )}
      <ParticipantsTable
        canAttend={canAttend}
        fileName={`peserta-${event.slug}`}
        rows={participants.map((p) => ({
          id: p.id,
          name: p.profile.full_name,
          email: p.profile.email,
          whatsapp: p.profile.whatsapp,
          domicile: p.profile.domicile,
          registeredIso: p.registered_at,
          registeredLabel: `${formatShortDate(p.registered_at)} ${formatTime(p.registered_at)}`,
          status: p.status,
          attended: p.attended,
        }))}
      />
      <p className="mt-3 text-xs text-muted-foreground">
        Data per {toWibParts(currentTimestamp()).time} WIB. Nomor WA hanya untuk menghubungi peserta soal kegiatan ini.
      </p>
    </>
  );
}
