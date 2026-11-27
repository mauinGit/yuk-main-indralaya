import "server-only";
import { cache } from "react";
import { backend } from "@/lib/backend";

/** Pendaftaran milik user yang login (sekali per request). Panggil di dalam <Suspense>. */
export const getMyRegistrations = cache(() => backend().listMyRegistrations());

/** Pendaftaran aktif user untuk satu kegiatan, kalau ada. */
export async function getMyActiveRegistration(eventId: string) {
  const regs = await getMyRegistrations();
  return regs.find((r) => r.event_id === eventId && r.status === "registered") ?? null;
}
