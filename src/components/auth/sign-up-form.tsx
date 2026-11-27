"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { PasswordInput } from "@/components/forms/password-input";
import { signUpAction } from "@/actions/auth";
import { applyFieldErrors } from "@/lib/form";
import { signUpSchema, type SignUpValues } from "@/lib/validations/auth";

export function SignUpForm({ next }: { next?: string }) {
  const [pending, startTransition] = useTransition();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { full_name: "", email: "", whatsapp: "", domicile: "", password: "", consent: false },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await signUpAction(values, next);
      if (!result) return;
      if (!result.ok) {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
        return;
      }
      if (result.data.needsConfirmation) setSentTo(result.data.email);
    }),
  );

  if (sentTo) {
    return (
      <div className="rounded-2xl border bg-white p-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-success-soft text-success-strong">
          <MailCheck className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-bold text-navy-600">Cek email kamu</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Kami mengirim tautan konfirmasi ke <span className="font-semibold text-foreground">{sentTo}</span>. Klik
          tautan itu untuk mengaktifkan akun. Kalau tidak ada di kotak masuk, cek folder spam.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/masuk">Ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.full_name}>
          <FieldLabel htmlFor="full_name">Nama lengkap</FieldLabel>
          <Input id="full_name" autoComplete="name" placeholder="Nama sesuai panggilan sehari-hari" aria-invalid={!!errors.full_name} {...form.register("full_name")} />
          <FieldError errors={[errors.full_name]} />
        </Field>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="nama@gmail.com" aria-invalid={!!errors.email} {...form.register("email")} />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={!!errors.whatsapp}>
          <FieldLabel htmlFor="whatsapp">Nomor WhatsApp</FieldLabel>
          <Input id="whatsapp" type="tel" autoComplete="tel" inputMode="tel" placeholder="0812-3456-7890" aria-invalid={!!errors.whatsapp} {...form.register("whatsapp")} />
          <FieldDescription>Dipakai pengurus untuk info perubahan jadwal.</FieldDescription>
          <FieldError errors={[errors.whatsapp]} />
        </Field>
        <Field data-invalid={!!errors.domicile}>
          <FieldLabel htmlFor="domicile">Domisili</FieldLabel>
          <Input id="domicile" autoComplete="address-level2" placeholder="Contoh: Indralaya" aria-invalid={!!errors.domicile} {...form.register("domicile")} />
          <FieldError errors={[errors.domicile]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
          <FieldDescription>Minimal 8 karakter.</FieldDescription>
          <FieldError errors={[errors.password]} />
        </Field>
        <Controller
          control={form.control}
          name="consent"
          render={({ field, fieldState }) => (
            <Field orientation="horizontal" data-invalid={fieldState.invalid} className="items-start">
              <Checkbox
                id="consent"
                checked={field.value}
                onCheckedChange={(v) => field.onChange(v === true)}
                aria-invalid={fieldState.invalid}
                className="mt-0.5"
              />
              <div className="space-y-1">
                <FieldLabel htmlFor="consent" className="text-sm leading-relaxed font-normal">
                  Saya setuju data saya (nama, email, WhatsApp, domisili) hanya dipakai pengurus untuk urusan
                  kegiatan Yuk Main Indralaya.
                </FieldLabel>
                <FieldError errors={[fieldState.error]} />
              </div>
            </Field>
          )}
        />
        <Button type="submit" variant="cta" size="lg" className="w-full" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Daftar akun
        </Button>
      </FieldGroup>
    </form>
  );
}
