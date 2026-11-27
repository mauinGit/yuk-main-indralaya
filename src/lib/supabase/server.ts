import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

/**
 * Client Supabase untuk Server Component, Server Action, dan Route Handler.
 * Membaca sesi dari cookie, jadi query berjalan sebagai user yang sedang login
 * (RLS berlaku). Buat baru di setiap request — jangan dibagi antar request.
 */
export async function createClient() {
  const { url, key } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Dipanggil dari Server Component (cookie read-only). Aman diabaikan
          // karena proxy.ts yang menyegarkan sesi di setiap request.
        }
      },
    },
  });
}
