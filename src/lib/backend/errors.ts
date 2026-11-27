import { fail } from "./types";

type DbError = { message: string; code?: string; hint?: string | null; details?: string | null };

const constraintMessages: [string, string][] = [
  ["events_registered_within_quota", "Kuota tidak boleh lebih kecil dari jumlah pendaftar saat ini."],
  ["events_published_requires_tutor", "Centang \"Tutor/PIC sudah konfirmasi\" dulu sebelum publish."],
  ["events_time_order", "Jam selesai harus setelah jam mulai."],
  ["events_deadline_before_start", "Batas pendaftaran harus sebelum kegiatan dimulai."],
  ["events_price_consistency", "Isi nominal biaya kalau tipe biayanya nominal."],
  ["events_slug_key", "Slug kegiatan sudah dipakai."],
  ["categories_slug_key", "Slug kategori sudah dipakai kategori lain."],
  ["categories_name_lower_key", "Nama kategori sudah ada."],
];

/** Ubah error Postgres/PostgREST/Supabase menjadi pesan Bahasa Indonesia yang ramah. */
export function friendlyDbError(error: DbError) {
  // Error dari fungsi kita: pesan sudah Bahasa Indonesia, kode mesin di hint.
  if (error.code === "P0001" || error.code === "42501") {
    return fail(error.message, error.hint ?? undefined);
  }
  const text = `${error.message} ${error.details ?? ""}`;
  for (const [needle, message] of constraintMessages) {
    if (text.includes(needle)) return fail(message, needle);
  }
  if (error.code === "23503") {
    return fail("Data ini masih dipakai data lain sehingga tidak bisa dihapus.", "in_use");
  }
  if (error.code === "23505") return fail("Data yang sama sudah ada.", "duplicate");
  if (error.code === "42501" || /permission denied|row-level security/i.test(error.message)) {
    return fail("Kamu tidak punya akses untuk melakukan ini.", "forbidden");
  }
  console.error("[db]", error);
  return fail("Terjadi kendala di server. Coba lagi sebentar lagi.", "unknown");
}

/** Pesan error Supabase Auth → Bahasa Indonesia. */
export function friendlyAuthError(error: { message: string; code?: string; status?: number }) {
  const m = error.message.toLowerCase();
  if (error.code === "invalid_credentials" || m.includes("invalid login credentials"))
    return fail("Email atau password salah.", "invalid_credentials");
  if (error.code === "email_not_confirmed" || m.includes("email not confirmed"))
    return fail("Email belum dikonfirmasi. Cek kotak masuk (atau folder spam) untuk tautan konfirmasi.", "email_not_confirmed");
  if (error.code === "user_already_exists" || m.includes("already registered"))
    return fail("Email ini sudah terdaftar. Silakan masuk.", "user_already_exists");
  if (error.code === "weak_password" || m.includes("password should"))
    return fail("Password terlalu lemah. Gunakan minimal 8 karakter.", "weak_password");
  if (error.code === "same_password")
    return fail("Password baru harus berbeda dari password lama.", "same_password");
  if (error.status === 429 || m.includes("rate limit"))
    return fail("Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.", "rate_limited");
  console.error("[auth]", error);
  return fail("Terjadi kendala saat memproses akun. Coba lagi sebentar lagi.", "unknown");
}
