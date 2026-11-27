"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { backend, type ActionResult } from "@/lib/backend";
import { fail, ok } from "@/lib/backend/types";
import { CACHE_TAGS } from "@/lib/data/public";
import { normalizeWhatsapp } from "@/lib/phone";
import { siteConfig } from "@/config/site";
import {
  fieldErrorsOf,
  forgotPasswordSchema,
  resetPasswordSchema,
  safeNext,
  signInSchema,
  signUpSchema,
} from "@/lib/validations/auth";

async function origin() {
  return (await headers()).get("origin") ?? siteConfig.url;
}

export async function signInAction(values: unknown, next?: string | null): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) return fail("Periksa lagi isian kamu.", "invalid", fieldErrorsOf(parsed.error));

  const result = await backend().signIn(parsed.data.email, parsed.data.password);
  if (!result.ok) return result;

  const profile = await backend().getSessionProfile();
  redirect(safeNext(next, profile?.role === "admin" ? "/admin" : "/dashboard"));
}

export async function signUpAction(
  values: unknown,
  next?: string | null,
): Promise<ActionResult<{ needsConfirmation: boolean; email: string }>> {
  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) return fail("Periksa lagi isian kamu.", "invalid", fieldErrorsOf(parsed.error));

  const { consent: _consent, ...data } = parsed.data;
  const target = safeNext(next, "/dashboard");
  const result = await backend().signUp(
    { ...data, email: data.email.toLowerCase(), whatsapp: normalizeWhatsapp(data.whatsapp)! },
    `${await origin()}/auth/confirm?next=${encodeURIComponent(target)}`,
  );
  if (!result.ok) return result;

  updateTag(CACHE_TAGS.stats);
  if (!result.data.needsConfirmation) redirect(target);
  return ok({ needsConfirmation: true, email: data.email });
}

/** Masuk/daftar dengan Google (Supabase OAuth). Akun baru lalu melengkapi WA & domisili. */
export async function googleSignInAction(next?: string | null): Promise<ActionResult> {
  const target = safeNext(next, "/dashboard");
  const result = await backend().signInWithGoogle(
    `${await origin()}/auth/confirm?next=${encodeURIComponent(target)}`,
  );
  if (!result.ok) return result;
  updateTag(CACHE_TAGS.stats);
  redirect(result.data.url);
}

export async function signOutAction() {
  await backend().signOut();
  redirect("/");
}

export async function forgotPasswordAction(values: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return fail("Periksa lagi isian kamu.", "invalid", fieldErrorsOf(parsed.error));
  return backend().requestPasswordReset(
    parsed.data.email.toLowerCase(),
    `${await origin()}/auth/confirm?next=/reset-password`,
  );
}

export async function resetPasswordAction(values: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(values);
  if (!parsed.success) return fail("Periksa lagi isian kamu.", "invalid", fieldErrorsOf(parsed.error));
  const result = await backend().updatePassword(parsed.data.password);
  if (!result.ok) return result;
  redirect("/dashboard?password=diperbarui");
}
