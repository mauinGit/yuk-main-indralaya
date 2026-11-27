"use server";

import { backend, type ActionResult } from "@/lib/backend";
import { fail } from "@/lib/backend/types";
import { getCurrentProfile } from "@/lib/auth";
import { normalizeWhatsapp } from "@/lib/phone";
import { fieldErrorsOf, profileSchema } from "@/lib/validations/auth";
import { invalidate } from "./cache";

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Ikut kegiatan (kuota dijaga atomik di database lewat RPC register_for_event). */
export async function joinEventAction(eventId: string): Promise<ActionResult> {
  if (!isUuid(eventId)) return fail("Kegiatan tidak valid.");
  const result = await backend().registerForEvent(eventId);
  // Segarkan juga saat gagal karena kuota penuh, supaya tombol berubah jadi "Kuota penuh".
  if (result.ok || result.code === "quota_full" || result.code === "deadline_passed") invalidate("events");
  return result;
}

/** Batalkan pendaftaran sendiri (maksimal H-1). */
export async function cancelEventAction(eventId: string): Promise<ActionResult> {
  if (!isUuid(eventId)) return fail("Kegiatan tidak valid.");
  const result = await backend().cancelRegistration(eventId);
  if (result.ok) invalidate("events");
  return result;
}

export async function updateProfileAction(values: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return fail("Periksa lagi isian kamu.", "invalid", fieldErrorsOf(parsed.error));
  const profile = await getCurrentProfile();
  if (profile && !profile.consent_at) {
    if (!parsed.data.consent)
      return fail("Centang persetujuan dulu.", "invalid", { consent: "Centang persetujuan dulu untuk melanjutkan." });
    const consent = await backend().giveConsent();
    if (!consent.ok) return consent;
  }
  const result = await backend().updateMyProfile({
    full_name: parsed.data.full_name,
    domicile: parsed.data.domicile,
    whatsapp: normalizeWhatsapp(parsed.data.whatsapp),
  });
  if (result.ok) invalidate();
  return result;
}
