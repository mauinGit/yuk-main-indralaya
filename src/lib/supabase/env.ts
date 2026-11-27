// NEXT_PUBLIC_* di-inline saat build, jadi harus ditulis lengkap (bukan dinamis).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Nilai contoh dari .env.example (xxxx) dianggap belum diisi. */
const isPlaceholder = (v: string | undefined) => !v || /x{6,}/i.test(v);

export function isSupabaseConfigured() {
  return !isPlaceholder(url) && !isPlaceholder(key);
}

/**
 * Mode contoh: Supabase belum diisi dan tidak berjalan di Vercel.
 * Di Vercel, Supabase yang belum diisi tetap dianggap error (build gagal),
 * jadi data contoh tidak pernah tampil di website yang sudah online.
 */
export function isDemoMode() {
  return !isSupabaseConfigured() && process.env.VERCEL !== "1";
}

export function getSupabaseEnv() {
  if (!url || !key) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local (lihat .env.example).",
    );
  }
  return { url, key };
}
