"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { updateProfileAction } from "@/actions/member";
import { applyFieldErrors } from "@/lib/form";
import { profileSchema, type ProfileValues } from "@/lib/validations/auth";

export function ProfileForm({
  defaults,
  email,
  needsConsent = false,
}: {
  defaults: ProfileValues;
  email: string;
  /** Akun dari Google belum menyetujui pemakaian data. */
  needsConsent?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: defaults });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await updateProfileAction(values);
      if (result.ok) {
        toast.success(result.message ?? "Profil tersimpan.");
        form.reset(values);
        if (needsConsent) router.push("/dashboard");
      } else {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
      }
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" value={email} disabled readOnly />
          <FieldDescription>Email dipakai untuk masuk dan tidak bisa diubah di sini.</FieldDescription>
        </Field>
        <Field data-invalid={!!errors.full_name}>
          <FieldLabel htmlFor="full_name">Nama lengkap</FieldLabel>
          <Input id="full_name" autoComplete="name" aria-invalid={!!errors.full_name} {...form.register("full_name")} />
          <FieldError errors={[errors.full_name]} />
        </Field>
        <Field data-invalid={!!errors.whatsapp}>
          <FieldLabel htmlFor="whatsapp">Nomor WhatsApp</FieldLabel>
          <Input id="whatsapp" type="tel" inputMode="tel" placeholder="0812-3456-7890" aria-invalid={!!errors.whatsapp} {...form.register("whatsapp")} />
          <FieldError errors={[errors.whatsapp]} />
        </Field>
        <Field data-invalid={!!errors.domicile}>
          <FieldLabel htmlFor="domicile">Domisili</FieldLabel>
          <Input id="domicile" aria-invalid={!!errors.domicile} {...form.register("domicile")} />
          <FieldError errors={[errors.domicile]} />
        </Field>
        {needsConsent && (
          <Controller
            control={form.control}
            name="consent"
            render={({ field, fieldState }) => (
              <Field orientation="horizontal" data-invalid={fieldState.invalid} className="items-start">
                <Checkbox
                  id="consent"
                  checked={field.value === true}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  aria-invalid={fieldState.invalid}
                  className="mt-0.5"
                />
                <div className="space-y-1">
                  <FieldLabel htmlFor="consent" className="text-sm leading-relaxed font-normal">
                    Saya setuju data saya (nama, email, WhatsApp, domisili) hanya dipakai pengurus untuk urusan kegiatan
                    Yuk Main Indralaya.
                  </FieldLabel>
                  <FieldError errors={[fieldState.error]} />
                </div>
              </Field>
            )}
          />
        )}
        <div>
          <Button type="submit" variant="cta" disabled={pending || (!isDirty && !needsConsent)}>
            {pending && <Spinner data-icon="inline-start" />}
            Simpan profil
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
