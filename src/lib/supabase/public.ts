import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

/**
 * Client tanpa cookie untuk data publik (kegiatan published, kategori aktif).
 * Selalu berjalan sebagai `anon`, jadi aman dipakai di dalam `"use cache"`
 * dan hasilnya boleh dibagi ke semua pengunjung.
 */
export function createPublicClient() {
  const { url, key } = getSupabaseEnv();
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
