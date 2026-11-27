"use client";

import { useTransition } from "react";
import { CalendarPlus, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Spinner } from "@/components/ui/spinner";
import { cancelEventAction, joinEventAction } from "@/actions/member";
import { cn } from "@/lib/utils";

type Size = "default" | "sm" | "lg";

/** Satu klik "Ikut kegiatan" untuk anggota yang sudah login. */
export function JoinButton({ eventId, size = "lg", className }: { eventId: string; size?: Size; className?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="cta"
      size={size}
      className={cn("w-full", className)}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await joinEventAction(eventId);
          if (result.ok) toast.success(result.message ?? "Kamu terdaftar!");
          else toast.error(result.error);
        })
      }
    >
      {pending ? <Spinner data-icon="inline-start" /> : <CalendarPlus data-icon="inline-start" />}
      {pending ? "Mendaftarkan…" : "Ikut kegiatan"}
    </Button>
  );
}

/** Batalkan pendaftaran dengan konfirmasi. */
export function CancelRegistrationButton({
  eventId,
  eventTitle,
  size = "default",
  className,
}: {
  eventId: string;
  eventTitle: string;
  size?: Size;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size={size} className={className} disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : <XCircle data-icon="inline-start" />}
          Batalkan
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Batalkan pendaftaran?</AlertDialogTitle>
          <AlertDialogDescription>
            Kursimu di &ldquo;{eventTitle}&rdquo; akan dilepas untuk peserta lain. Kamu masih bisa daftar lagi selama
            kuota tersedia.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Tidak jadi</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              startTransition(async () => {
                const result = await cancelEventAction(eventId);
                if (result.ok) toast.success(result.message ?? "Pendaftaran dibatalkan.");
                else toast.error(result.error);
              })
            }
          >
            Ya, batalkan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
