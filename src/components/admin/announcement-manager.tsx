"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import { deleteAnnouncementAction, saveAnnouncementAction } from "@/actions/admin";
import { applyFieldErrors } from "@/lib/form";
import { announcementFormSchema, type AnnouncementFormValues } from "@/lib/validations/admin";

export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  publishLabel: string;
  publishDate: string;
  publishTime: string;
  live: boolean;
};

function AnnouncementDialog({
  open,
  onOpenChange,
  item,
  now,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: AnnouncementRow | null;
  now: { date: string; time: string };
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementFormSchema),
    defaultValues: item
      ? { title: item.title, body: item.body, publish_date: item.publishDate, publish_time: item.publishTime }
      : { title: "", body: "", publish_date: now.date, publish_time: now.time },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveAnnouncementAction(item?.id ?? null, values);
      if (!result.ok) {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Tersimpan.");
      onOpenChange(false);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit pengumuman" : "Buat pengumuman"}</DialogTitle>
          <DialogDescription>Tampil di dashboard anggota mulai tanggal tayang.</DialogDescription>
        </DialogHeader>
        <form id="announcement-form" onSubmit={onSubmit} noValidate>
          <FieldGroup className="gap-5">
            <Field data-invalid={!!errors.title}>
              <FieldLabel htmlFor="ann-title">Judul</FieldLabel>
              <Input id="ann-title" aria-invalid={!!errors.title} {...form.register("title")} />
              <FieldError errors={[errors.title]} />
            </Field>
            <Field data-invalid={!!errors.body}>
              <FieldLabel htmlFor="ann-body">Isi</FieldLabel>
              <Textarea id="ann-body" rows={5} aria-invalid={!!errors.body} {...form.register("body")} />
              <FieldError errors={[errors.body]} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!errors.publish_date}>
                <FieldLabel htmlFor="ann-date">Tanggal tayang</FieldLabel>
                <Input id="ann-date" type="date" {...form.register("publish_date")} />
                <FieldError errors={[errors.publish_date]} />
              </Field>
              <Field data-invalid={!!errors.publish_time}>
                <FieldLabel htmlFor="ann-time">Jam (WIB)</FieldLabel>
                <Input id="ann-time" type="time" {...form.register("publish_time")} />
                <FieldError errors={[errors.publish_time]} />
              </Field>
            </div>
            <FieldDescription>Isi tanggal ke depan untuk menjadwalkan pengumuman.</FieldDescription>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="announcement-form" variant="cta" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AnnouncementManager({ items, now }: { items: AnnouncementRow[]; now: { date: string; time: string } }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementRow | null>(null);
  const [key, setKey] = useState(0);
  const [, startTransition] = useTransition();

  const openDialog = (item: AnnouncementRow | null) => {
    setEditing(item);
    setKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button variant="cta" onClick={() => openDialog(null)}>
          <Plus data-icon="inline-start" /> Buat pengumuman
        </Button>
      </div>
      {items.length === 0 ? (
        <Empty className="rounded-2xl border bg-white py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Megaphone />
            </EmptyMedia>
            <EmptyTitle>Belum ada pengumuman</EmptyTitle>
            <EmptyDescription>Pengumuman tampil di dashboard semua anggota.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((a) => (
            <li key={a.id} className="rounded-2xl border bg-white p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={a.live ? "success" : "warning"}>{a.live ? "Tayang" : "Terjadwal"}</StatusBadge>
                    <span className="text-xs text-muted-foreground">{a.publishLabel}</span>
                  </div>
                  <h3 className="mt-2 font-bold">{a.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{a.body}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => openDialog(a)} aria-label="Edit pengumuman">
                    <Pencil />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Hapus pengumuman" className="text-destructive hover:text-destructive">
                        <Trash2 />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Hapus pengumuman?</AlertDialogTitle>
                        <AlertDialogDescription>&ldquo;{a.title}&rdquo; akan hilang dari dashboard anggota. Tindakan ini tidak bisa dibatalkan.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() =>
                            startTransition(async () => {
                              const result = await deleteAnnouncementAction(a.id);
                              if (result.ok) toast.success(result.message ?? "Dihapus.");
                              else toast.error(result.error);
                            })
                          }
                        >
                          Hapus
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AnnouncementDialog key={key} open={open} onOpenChange={setOpen} item={editing} now={now} />
    </>
  );
}
