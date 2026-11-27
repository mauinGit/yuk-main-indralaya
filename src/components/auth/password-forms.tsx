"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { PasswordInput } from "@/components/forms/password-input";
import { forgotPasswordAction, resetPasswordAction } from "@/actions/auth";
import { applyFieldErrors } from "@/lib/form";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordValues,
  type ResetPasswordValues,
} from "@/lib/validations/auth";

export function ForgotPasswordForm({ demo }: { demo?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await forgotPasswordAction(values);
      if (!result.ok) {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
        return;
      }
      setSentTo(values.email);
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
          {demo
            ? "Mode contoh: email tidak benar-benar dikirim. Setelah Supabase tersambung, tautan reset akan masuk ke email."
            : `Kalau ${sentTo} terdaftar, kami sudah mengirim tautan untuk membuat password baru. Tautan berlaku sebentar, jadi segera dibuka.`}
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/masuk">Kembali ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email akun</FieldLabel>
          <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="nama@gmail.com" aria-invalid={!!errors.email} {...form.register("email")} />
          <FieldError errors={[errors.email]} />
        </Field>
        <Button type="submit" variant="cta" size="lg" className="w-full" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Kirim tautan reset
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ResetPasswordForm() {
  const [pending, startTransition] = useTransition();
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await resetPasswordAction(values);
      if (result && !result.ok) {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
      }
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Password baru</FieldLabel>
          <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
          <FieldError errors={[errors.password]} />
        </Field>
        <Field data-invalid={!!errors.confirm}>
          <FieldLabel htmlFor="confirm">Ulangi password baru</FieldLabel>
          <PasswordInput id="confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
          <FieldError errors={[errors.confirm]} />
        </Field>
        <Button type="submit" variant="cta" size="lg" className="w-full" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Simpan password baru
        </Button>
      </FieldGroup>
    </form>
  );
}
