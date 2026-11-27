import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { backend, type SessionProfile } from "@/lib/backend";

export type { SessionProfile };

/**
 * Profil user yang sedang login, atau null.
 * Membaca cookie → komponen pemanggil harus berada di dalam <Suspense>.
 * Dibungkus React cache() supaya hanya sekali per request.
 */
export const getCurrentProfile = cache(async (): Promise<SessionProfile | null> => {
  // Sesi selalu per request; tandai eksplisit supaya data turunan (jam sekarang, dsb.) aman.
  await connection();
  return backend().getSessionProfile();
});

/** Wajib login. Kalau belum, arahkan ke halaman masuk lalu kembali ke `next`. */
export async function requireMember(next = "/dashboard") {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/masuk?next=${encodeURIComponent(next)}`);
  return profile;
}

/** Wajib admin (dicek di server, bukan hanya di proxy). */
export async function requireAdmin() {
  const profile = await requireMember("/admin");
  if (profile.role !== "admin") redirect("/dashboard");
  return profile;
}
