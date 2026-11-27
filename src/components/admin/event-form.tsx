"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { createEventAction, updateEventAction } from "@/actions/admin";
import { applyFieldErrors } from "@/lib/form";
import { eventFormSchema, type EventFormValues } from "@/lib/validations/admin";
export type CategoryOption = { id: string; name: string; is_active: boolean };

function dayBefore(date: string) {
  const d = new Date(`${date}T12:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 rounded-2xl border bg-white p-5 sm:p-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <h2 className="font-bold text-navy-600">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <FieldSet>
        <FieldGroup className="gap-5">{children}</FieldGroup>
      </FieldSet>
    </section>
  );
}

export function EventForm({
  eventId,
  defaults,
  categories,

  minQuota = 1,
}: {
  eventId?: string;
  defaults: EventFormValues;
  categories: CategoryOption[];

  /** Jumlah pendaftar aktif; kuota tidak boleh di bawah ini. */
  minQuota?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [deadlineTouched, setDeadlineTouched] = useState(Boolean(eventId));
  const form = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues: defaults });
  const { errors, isDirty } = form.formState;
  const priceType = useWatch({ control: form.control, name: "price_type" });

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      if (values.quota < minQuota) {
        form.setError("quota", { message: `Kuota minimal ${minQuota} (jumlah pendaftar saat ini).` });
        return;
      }
      const result = eventId ? await updateEventAction(eventId, values) : await createEventAction(values);
      if (!result.ok) {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Tersimpan.");
      if (!eventId && result.data && "id" in result.data) router.push(`/admin/kegiatan/${result.data.id}`);
      else form.reset(values);
    }),
  );

  const num = { setValueAs: (v: string) => (v === "" ? Number.NaN : Number(v)) };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Section title="Kegiatan" description="Nama, deskripsi, dan foto diambil otomatis dari menu Kategori.">
        <Controller
          control={form.control}
          name="category"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="category">Jenis kegiatan</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="category" className="w-full sm:max-w-sm" aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder="Pilih kegiatan…" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                      {!c.is_active && " (nonaktif)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>Kegiatan baru? Tambahkan dulu di menu Kategori.</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      </Section>

      <Section title="Waktu & tempat" description="Semua jam dalam WIB.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field data-invalid={!!errors.date}>
            <FieldLabel htmlFor="date">Tanggal</FieldLabel>
            <Input
              id="date"
              type="date"
              aria-invalid={!!errors.date}
              {...form.register("date", {
                onChange: (e) => {
                  if (!deadlineTouched && e.target.value) {
                    form.setValue("deadline_date", dayBefore(e.target.value));
                    form.setValue("deadline_time", "23:59");
                  }
                },
              })}
            />
            <FieldError errors={[errors.date]} />
          </Field>
          <Field data-invalid={!!errors.start_time}>
            <FieldLabel htmlFor="start_time">Jam mulai</FieldLabel>
            <Input id="start_time" type="time" aria-invalid={!!errors.start_time} {...form.register("start_time")} />
            <FieldError errors={[errors.start_time]} />
          </Field>
          <Field data-invalid={!!errors.end_time}>
            <FieldLabel htmlFor="end_time">Jam selesai</FieldLabel>
            <Input id="end_time" type="time" aria-invalid={!!errors.end_time} {...form.register("end_time")} />
            <FieldError errors={[errors.end_time]} />
          </Field>
        </div>
        <Field data-invalid={!!errors.location}>
          <FieldLabel htmlFor="location">Lokasi</FieldLabel>
          <Input id="location" placeholder="Nama tempat dan alamat singkat" aria-invalid={!!errors.location} {...form.register("location")} />
          <FieldError errors={[errors.location]} />
        </Field>
        <Field data-invalid={!!errors.maps_url}>
          <FieldLabel htmlFor="maps_url">Link Google Maps</FieldLabel>
          <Input id="maps_url" type="url" placeholder="https://maps.app.goo.gl/…" aria-invalid={!!errors.maps_url} {...form.register("maps_url")} />
          <FieldDescription>Opsional. Buka lokasi di Google Maps → Bagikan → Salin link.</FieldDescription>
          <FieldError errors={[errors.maps_url]} />
        </Field>
      </Section>

      <Section title="Peserta & biaya">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.pic_name}>
            <FieldLabel htmlFor="pic_name">Tutor / PIC</FieldLabel>
            <Input id="pic_name" placeholder="Contoh: Kak Rani" aria-invalid={!!errors.pic_name} {...form.register("pic_name")} />
            <FieldError errors={[errors.pic_name]} />
          </Field>
          <Field data-invalid={!!errors.quota}>
            <FieldLabel htmlFor="quota">Kuota peserta</FieldLabel>
            <Input id="quota" type="number" inputMode="numeric" min={minQuota} aria-invalid={!!errors.quota} {...form.register("quota", num)} />
            {minQuota > 1 && <FieldDescription>Sudah ada {minQuota} pendaftar aktif.</FieldDescription>}
            <FieldError errors={[errors.quota]} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.deadline_date}>
            <FieldLabel htmlFor="deadline_date">Batas pendaftaran (tanggal)</FieldLabel>
            <Input
              id="deadline_date"
              type="date"
              aria-invalid={!!errors.deadline_date}
              {...form.register("deadline_date", { onChange: () => setDeadlineTouched(true) })}
            />
            <FieldDescription>Otomatis H-1 pukul 23.59, bisa diubah.</FieldDescription>
            <FieldError errors={[errors.deadline_date]} />
          </Field>
          <Field data-invalid={!!errors.deadline_time}>
            <FieldLabel htmlFor="deadline_time">Batas pendaftaran (jam)</FieldLabel>
            <Input
              id="deadline_time"
              type="time"
              aria-invalid={!!errors.deadline_time}
              {...form.register("deadline_time", { onChange: () => setDeadlineTouched(true) })}
            />
            <FieldError errors={[errors.deadline_time]} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Controller
            control={form.control}
            name="price_type"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="price_type">Biaya</FieldLabel>
                <Select
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    if (v !== "nominal") form.setValue("price_amount", null);
                  }}
                >
                  <SelectTrigger id="price_type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gratis">Gratis</SelectItem>
                    <SelectItem value="nominal">Nominal (Rp)</SelectItem>
                    <SelectItem value="donasi">Donasi sukarela</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
          {priceType === "nominal" && (
            <Field data-invalid={!!errors.price_amount}>
              <FieldLabel htmlFor="price_amount">Nominal</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText>Rp</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="price_amount"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  placeholder="35000"
                  aria-invalid={!!errors.price_amount}
                  {...form.register("price_amount", { setValueAs: (v: string) => (v === "" ? null : Number(v)) })}
                />
              </InputGroup>
              <FieldError errors={[errors.price_amount]} />
            </Field>
          )}
        </div>
      </Section>

      <div className="sticky bottom-0 z-30 -mx-4 border-t bg-white/95 backdrop-blur sm:-mx-6 lg:-mx-8">
        <div className="flex items-center justify-end gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="mr-auto hidden text-sm text-muted-foreground sm:block">
            {eventId ? (isDirty ? "Ada perubahan yang belum disimpan." : "Semua perubahan tersimpan.") : "Disimpan sebagai draft dulu."}
          </p>
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Batal
          </Button>
          <Button type="submit" variant="cta" disabled={pending || (Boolean(eventId) && !isDirty)}>
            {pending ? <Spinner data-icon="inline-start" /> : <Save data-icon="inline-start" />}
            {eventId ? "Simpan perubahan" : "Simpan sebagai draft"}
          </Button>
        </div>
      </div>
    </form>
  );
}
