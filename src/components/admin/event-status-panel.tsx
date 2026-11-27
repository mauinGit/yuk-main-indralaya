"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Ban, CheckCheck, Copy, ExternalLink, Rocket, Trash2, TriangleAlert, Undo2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import {
  deleteEventAction,
  duplicateEventAction,
  publishEventAction,
  setEventStatusAction,
} from "@/actions/admin";
import type { ActionResult } from "@/lib/backend/types";
import { eventStatusLabel } from "@/lib/events";
import type { EventStatus } from "@/types/database";

type Props = {
  id: string;
  slug: string;
  title: string;
  status: EventStatus;
  daysUntil: number;
  isPast: boolean;
  hasRegistrations: boolean;
  registeredCount: number;
  publishedLabel: string | null;
};

function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Panel status kegiatan: publish (wajib konfirmasi tutor), selesai, batal, hapus, duplikat. */
export function EventStatusPanel(props: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [publishOpen, setPublishOpen] = useState(false);
  const [tutorConfirmed, setTutorConfirmed] = useState(false);
  const status = eventStatusLabel[props.status];

  const run = (fn: () => Promise<ActionResult<unknown>>, after?: (r: ActionResult<unknown>) => void) =>
    startTransition(async () => {
      const result = await fn();
      if (result.ok) {
        if (result.message) toast.success(result.message);
        after?.(result);
      } else toast.error(result.error);
    });

  const canPublish = props.status === "draft" || props.status === "dibatalkan";

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-navy-600">Status</h2>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {props.status === "draft" && "Belum terlihat publik. Publish setelah tutor/PIC mengonfirmasi jadwal."}
        {props.status === "published" && (props.publishedLabel ? `Dipublish ${props.publishedLabel}.` : "Terlihat publik.")}
        {props.status === "selesai" && "Kegiatan sudah selesai. Jangan lupa isi absensi peserta."}
        {props.status === "dibatalkan" && "Kegiatan dibatalkan dan tidak terlihat publik. Data pendaftar tetap tersimpan."}
      </p>

      <div className="mt-4 grid gap-2">
        {canPublish && (
          <Dialog open={publishOpen} onOpenChange={(o) => { setPublishOpen(o); if (!o) setTutorConfirmed(false); }}>
            <DialogTrigger asChild>
              <Button variant="cta" className="w-full" disabled={pending}>
                <Rocket data-icon="inline-start" /> Publish kegiatan
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Publish &ldquo;{props.title}&rdquo;?</DialogTitle>
                <DialogDescription>Setelah dipublish, kegiatan langsung terlihat publik dan bisa didaftari.</DialogDescription>
              </DialogHeader>
              {props.daysUntil < 5 && !props.isPast && (
                <div className="flex gap-3 rounded-xl border border-amber-200 bg-warning-soft p-3 text-sm text-amber-900">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p>
                    Kegiatan ini tinggal <strong>{props.daysUntil <= 0 ? "hari ini" : `${props.daysUntil} hari lagi`}</strong>{" "}
                    (kurang dari H-5). Peserta punya sedikit waktu untuk mendaftar. Tetap boleh dipublish.
                  </p>
                </div>
              )}
              {props.isPast && (
                <div className="flex gap-3 rounded-xl border border-amber-200 bg-warning-soft p-3 text-sm text-amber-900">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p>Tanggal kegiatan ini sudah lewat. Periksa lagi tanggalnya sebelum publish.</p>
                </div>
              )}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 has-[[data-state=checked]]:border-success has-[[data-state=checked]]:bg-success-soft">
                <Checkbox checked={tutorConfirmed} onCheckedChange={(v) => setTutorConfirmed(v === true)} className="mt-0.5" />
                <span className="text-sm">
                  <span className="font-semibold">Tutor/PIC sudah konfirmasi</span>
                  <span className="block text-muted-foreground">Tanggal, jam, dan lokasi sudah disetujui tutor/PIC.</span>
                </span>
              </label>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setPublishOpen(false)}>
                  Batal
                </Button>
                <Button
                  variant="cta"
                  disabled={!tutorConfirmed || pending}
                  onClick={() => run(() => publishEventAction(props.id, tutorConfirmed), () => setPublishOpen(false))}
                >
                  {pending && <Spinner data-icon="inline-start" />}
                  Publish sekarang
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {props.status === "published" && (
          <>
            <Button asChild variant="outline" className="w-full">
              <Link href={`/kegiatan/${props.slug}`} target="_blank">
                <ExternalLink data-icon="inline-start" /> Lihat di website
              </Link>
            </Button>
            {props.isPast && (
              <Button variant="outline" className="w-full" disabled={pending} onClick={() => run(() => setEventStatusAction(props.id, "selesai"))}>
                <CheckCheck data-icon="inline-start" /> Tandai selesai
              </Button>
            )}
            {!props.hasRegistrations && (
              <Button variant="ghost" className="w-full" disabled={pending} onClick={() => run(() => setEventStatusAction(props.id, "draft"))}>
                <Undo2 data-icon="inline-start" /> Kembalikan ke draft
              </Button>
            )}
            <ConfirmAction
              trigger={
                <Button variant="ghost" className="w-full text-destructive hover:text-destructive" disabled={pending}>
                  <Ban data-icon="inline-start" /> Batalkan kegiatan
                </Button>
              }
              title="Batalkan kegiatan ini?"
              description={`Kegiatan akan disembunyikan dari publik. ${props.registeredCount} peserta tetap tercatat dan akan melihat status "Dibatalkan pengurus" di dashboard mereka. Jangan lupa kabari peserta lewat WhatsApp.`}
              confirmLabel="Ya, batalkan"
              destructive
              onConfirm={() => run(() => setEventStatusAction(props.id, "dibatalkan"))}
            />
          </>
        )}

        <Button asChild variant="outline" className="w-full">
          <Link href={`/admin/kegiatan/${props.id}/peserta`}>
            <Users data-icon="inline-start" /> Peserta ({props.registeredCount})
          </Link>
        </Button>
        <Button
          variant="outline"
          className="w-full"
          disabled={pending}
          onClick={() =>
            run(
              () => duplicateEventAction(props.id),
              (r) => r.ok && r.data && router.push(`/admin/kegiatan/${(r.data as { id: string }).id}`),
            )
          }
        >
          <Copy data-icon="inline-start" /> Duplikat untuk minggu depan
        </Button>

        {props.hasRegistrations ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Kegiatan yang sudah punya pendaftar tidak bisa dihapus, hanya bisa dibatalkan.
          </p>
        ) : (
          <ConfirmAction
            trigger={
              <Button variant="ghost" className="w-full text-destructive hover:text-destructive" disabled={pending}>
                <Trash2 data-icon="inline-start" /> Hapus kegiatan
              </Button>
            }
            title="Hapus kegiatan ini?"
            description="Kegiatan belum punya pendaftar, jadi bisa dihapus permanen. Tindakan ini tidak bisa dibatalkan."
            confirmLabel="Hapus permanen"
            destructive
            onConfirm={() => run(() => deleteEventAction(props.id), () => router.push("/admin/kegiatan"))}
          />
        )}
      </div>
    </section>
  );
}
