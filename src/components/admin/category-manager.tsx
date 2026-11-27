"use client";

import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Shapes } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { saveCategoryAction, toggleCategoryAction } from "@/actions/admin";
import type { AdminCategory } from "@/lib/backend/types";
import { applyFieldErrors } from "@/lib/form";
import { CoverImage } from "@/components/events/cover-image";
import { categoryFormSchema, type CategoryFormValues } from "@/lib/validations/admin";
import { ImageUpload } from "./image-upload";


function CategoryDialog({
  open,
  onOpenChange,
  category,
  demo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: AdminCategory | null;
  demo: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: category
      ? { name: category.name, description: category.description ?? "", image_url: category.image_url, is_active: category.is_active }
      : { name: "", description: "", image_url: null, is_active: true },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveCategoryAction(category?.id ?? null, values);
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
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{category ? `Edit ${category.name}` : "Tambah kegiatan"}</DialogTitle>
          <DialogDescription>Kegiatan nonaktif tidak tampil di landing page, tapi data lamanya tetap tersimpan.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate id="category-form">
          <FieldGroup className="gap-5">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="cat-name">Nama kegiatan</FieldLabel>
              <Input id="cat-name" placeholder="Contoh: Merajut" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="cat-desc">Deskripsi singkat</FieldLabel>
              <Textarea id="cat-desc" rows={4} placeholder="Ceritakan kegiatannya dalam 1–2 kalimat." aria-invalid={!!errors.description} {...form.register("description")} />
              <FieldDescription>Tampil di landing page dan di setiap sesi kegiatan ini.</FieldDescription>
              <FieldError errors={[errors.description]} />
            </Field>
            <Field>
              <FieldLabel>Foto</FieldLabel>
              <Controller
                control={form.control}
                name="image_url"
                render={({ field }) => (
                  <ImageUpload value={field.value} onChange={field.onChange} folder="categories" demo={demo} className="max-w-sm" />
                )}
              />
            </Field>
            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch id="cat-active" checked={field.value} onCheckedChange={field.onChange} />
                  <FieldLabel htmlFor="cat-active">Aktif (tampil di landing page)</FieldLabel>
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="category-form" variant="cta" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CategoryManager({ categories, demo }: { categories: AdminCategory[]; demo: boolean }) {
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [open, setOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const openDialog = (c: AdminCategory | null) => {
    setEditing(c);
    setDialogKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button variant="cta" onClick={() => openDialog(null)}>
          <Plus data-icon="inline-start" /> Tambah kegiatan
        </Button>
      </div>
      <div className="rounded-2xl border bg-white">
        {categories.length === 0 ? (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Shapes />
              </EmptyMedia>
              <EmptyTitle>Belum ada kegiatan</EmptyTitle>
              <EmptyDescription>Tambahkan kategori seperti Painting, Memanah, atau Merajut.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Kegiatan</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>Sesi</TableHead>
                <TableHead>Aktif</TableHead>
                <TableHead className="w-12 pr-5">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((c) => (
                <TableRow key={c.id} className={c.is_active ? undefined : "bg-muted/40"}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <CoverImage src={c.image_url} alt="" color={c.color} category={c.slug} sizes="40px" />
                      </span>
                      <p className="font-semibold">{c.name}</p>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md whitespace-normal text-muted-foreground">
                    <span className="line-clamp-2">{c.description ?? "–"}</span>
                  </TableCell>
                  <TableCell>{c.event_count}</TableCell>
                  <TableCell>
                    <Switch
                      checked={c.is_active}
                      disabled={pendingId === c.id}
                      aria-label={`Aktifkan ${c.name}`}
                      onCheckedChange={(v) =>
                        startTransition(async () => {
                          setPendingId(c.id);
                          const result = await toggleCategoryAction(c.id, v);
                          setPendingId(null);
                          if (result.ok) toast.success(result.message ?? "Tersimpan.");
                          else toast.error(result.error);
                        })
                      }
                    />
                  </TableCell>
                  <TableCell className="pr-5">
                    <Button variant="ghost" size="icon-sm" onClick={() => openDialog(c)} aria-label={`Edit ${c.name}`}>
                      <Pencil />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <CategoryDialog
        key={dialogKey}
        open={open}
        onOpenChange={setOpen}
        category={editing}
        demo={demo}
      />
    </>
  );
}
