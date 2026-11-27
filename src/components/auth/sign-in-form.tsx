"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { PasswordInput } from "@/components/forms/password-input";
import { signInAction } from "@/actions/auth";
import { applyFieldErrors } from "@/lib/form";
import { signInSchema, type SignInValues } from "@/lib/validations/auth";

type DemoAccount = { label: string; email: string; password: string };

export function SignInForm({ next, demoAccounts }: { next?: string; demoAccounts?: DemoAccount[] }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await signInAction(values, next);
      if (result && !result.ok) {
        applyFieldErrors(form.setError, result.fieldErrors);
        toast.error(result.error);
      }
    }),
  );

  return (
    <div className="space-y-6">
      {demoAccounts && demoAccounts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-warning-soft p-4">
          <p className="text-sm font-semibold text-amber-900">Akun contoh untuk dicoba</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {demoAccounts.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => {
                  form.setValue("email", a.email, { shouldValidate: true });
                  form.setValue("password", a.password, { shouldValidate: true });
                }}
                className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-left text-sm transition-colors hover:border-amber-300 hover:bg-amber-50"
              >
                <span className="block font-semibold text-navy-700">{a.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {a.email} · {a.password}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="nama@gmail.com"
              aria-invalid={!!errors.email}
              {...form.register("email")}
            />
            <FieldError errors={[errors.email]} />
          </Field>
          <Field data-invalid={!!errors.password}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Link href="/lupa-password" className="text-sm font-medium text-navy-600 hover:text-cta">
                Lupa password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...form.register("password")}
            />
            <FieldError errors={[errors.password]} />
          </Field>
          <Button type="submit" variant="cta" size="lg" className="w-full" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Masuk
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}
