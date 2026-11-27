# Yuk Main Indralaya

Website komunitas kegiatan akhir pekan di Indralaya: lihat kegiatan, daftar akun, ikut kegiatan, dan kelola semuanya dari admin panel.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase (Auth, Postgres, Storage, RLS) · Vercel

## Menjalankan secara lokal

1. Install dependensi

   ```bash
   npm install
   ```

2. Siapkan database Supabase (lihat bagian berikut), lalu salin `.env.example` menjadi `.env.local` dan isi URL + publishable key project.

3. Jalankan

   ```bash
   npm run dev
   ```

   Buka http://localhost:3000.

## Mode contoh (tanpa Supabase)

Kalau `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` di `.env.local` masih kosong, website berjalan dalam **mode contoh**: data disimpan di memori server (hilang saat server direstart) dan ada bar kuning di atas halaman. Semua fitur bisa dicoba:

| Akun | Email | Password |
|---|---|---|
| Admin | `admin@yukmain.id` | `admin123` |
| Anggota | `anggota@yukmain.id` | `anggota123` |

Di Vercel, tanpa variabel Supabase build akan gagal, kecuali untuk **preview tanpa Supabase**: tambahkan environment variable `DEMO_MODE` = `1`. Data contoh disimpan di memori server Vercel, jadi perubahan (daftar kegiatan, edit admin, akun baru) bisa ter-reset sewaktu-waktu; akun contoh di atas tetap bisa dipakai. Hapus `DEMO_MODE` begitu Supabase sudah diisi.

## Database

Semua skema ada di `supabase/migrations/` dan data contoh di `supabase/seed.sql`.

**Cara termudah — SQL Editor di Supabase Dashboard.** Jalankan file berikut **berurutan**, masing-masing sekali:

1. `supabase/migrations/20261127000100_schema.sql` — enum, tabel, index, constraint
2. `supabase/migrations/20261127000200_functions.sql` — trigger & RPC (daftar/batal kegiatan, statistik)
3. `supabase/migrations/20261127000300_rls.sql` — hak akses & Row Level Security
4. `supabase/migrations/20261127000400_storage.sql` — bucket `media` untuk foto
5. `supabase/migrations/20261127000500_google_login.sql` — persetujuan data untuk akun Google
6. `supabase/seed.sql` — 4 kegiatan + 6 sesi contoh (opsional)
7. `supabase/seed-accounts.sql` — akun admin & anggota contoh dengan password di tabel atas (opsional; **hapus atau ganti password sebelum dipakai sungguhan**)

Lalu di **Authentication → URL Configuration** isi *Site URL* `http://localhost:3000` dan tambahkan *Redirect URL* `http://localhost:3000/**` (nanti tambahkan juga domain Vercel).

**Alternatif — Supabase CLI:**

```bash
npx supabase login
npx supabase init            # sekali saja, membuat supabase/config.toml
npx supabase link --project-ref <project-ref>
npx supabase db push --include-seed
```

**Admin pertama.** Daftar akun lewat website, lalu jalankan di SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'email-kamu@contoh.com';
```

Setelah itu admin lain bisa diangkat dari halaman Admin → Anggota.

### Aturan yang dijaga database

| Aturan | Di mana |
|---|---|
| Kuota tidak pernah terlampaui, termasuk saat klik bersamaan | RPC `register_for_event` (lock baris kegiatan) + CHECK `events_registered_within_quota` |
| Satu anggota hanya terdaftar sekali per kegiatan | partial unique index `registrations_one_active_per_user` |
| Batal paling lambat H-1 (00.00 WIB di hari kegiatan) | RPC `cancel_registration` |
| Kegiatan baru selalu draft | trigger `events_enforce_rules` |
| Publish wajib "tutor sudah konfirmasi", tercatat siapa & kapan | CHECK `events_published_requires_tutor` + trigger |
| Kegiatan berpendaftar tidak bisa dihapus / dikembalikan ke draft | FK `ON DELETE RESTRICT` + trigger |
| Anggota tidak bisa mengubah role sendiri | grant kolom + RPC `set_member_role` |

### Login dengan Google (opsional)

1. Di [Google Cloud Console](https://console.cloud.google.com/apis/credentials) buat **OAuth client ID** tipe *Web application*.
   - *Authorized redirect URI*: `https://<project-ref>.supabase.co/auth/v1/callback` (salin persis dari Supabase).
2. Di Supabase: **Authentication → Sign In / Providers → Google** → aktifkan, tempel *Client ID* & *Client Secret*.
3. Pastikan *Redirect URLs* di Supabase sudah berisi `http://localhost:3000/**` dan domain Vercel.

Akun dari Google belum punya nomor WhatsApp & domisili, jadi anggota diminta melengkapi profil (plus centang persetujuan data) sebelum bisa ikut kegiatan. Di mode contoh, tombol Google mensimulasikan alur ini.

## Konsep data

- **Kategori = jenis kegiatan** (Painting Art, Memanah, …): nama, deskripsi, dan foto diisi sekali di Admin → Kategori.
- **Sesi kegiatan** hanya berisi waktu, tempat, tutor/PIC, kuota, dan biaya. Nama, deskripsi, dan fotonya diambil otomatis dari kategori.

## Struktur folder

```
src/
  app/            halaman (App Router)
  components/ui/  komponen shadcn
  config/site.ts  teks & kontak komunitas (edit di sini)
  lib/            helper: supabase, format tanggal WIB, nomor WA
  types/          tipe database
supabase/
  migrations/     skema SQL
  seed.sql        data contoh
public/
  logo.png        logo komunitas (taruh di sini)
  placeholders/   gambar contoh kegiatan
```
