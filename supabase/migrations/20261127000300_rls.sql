-- =============================================================================
-- Yuk Main Indralaya · 03 · Hak akses & Row Level Security
--   Publik (anon)   : baca kegiatan published & kategori aktif.
--   Anggota         : baca/ubah profil sendiri, baca pendaftaran sendiri.
--                     Daftar & batal HANYA lewat RPC.
--   Admin           : akses penuh.
-- Catatan: (select auth.uid()) / (select public.is_admin()) dibungkus SELECT
-- agar dievaluasi sekali per query, bukan per baris.
-- =============================================================================

alter table public.profiles      enable row level security;
alter table public.categories    enable row level security;
alter table public.events        enable row level security;
alter table public.registrations enable row level security;
alter table public.announcements enable row level security;

-- ---------------------------------------------------------------------------
-- Hak dasar (RLS tetap menyaring baris)
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.categories, public.events,
              public.registrations, public.announcements
  from anon, authenticated;

grant select on public.categories, public.events to anon;
grant select, insert, update, delete on public.categories, public.events, public.announcements to authenticated;
grant select, update on public.registrations to authenticated;
grant select on public.profiles to authenticated;
-- Anggota hanya boleh mengubah kolom ini. role diubah lewat RPC set_member_role;
-- email disinkronkan dari auth.users.
grant update (full_name, whatsapp, domicile) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles: anggota baca profil sendiri"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: admin baca semua"
  on public.profiles for select to authenticated
  using ((select public.is_admin()));

create policy "profiles: anggota ubah profil sendiri"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles: admin ubah semua"
  on public.profiles for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create policy "categories: semua orang baca yang aktif"
  on public.categories for select to anon, authenticated
  using (is_active);

create policy "categories: admin baca semua"
  on public.categories for select to authenticated
  using ((select public.is_admin()));

create policy "categories: admin tambah"
  on public.categories for insert to authenticated
  with check ((select public.is_admin()));

create policy "categories: admin ubah"
  on public.categories for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "categories: admin hapus"
  on public.categories for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------------
create policy "events: semua orang baca yang published"
  on public.events for select to anon, authenticated
  using (status = 'published');

-- Supaya riwayat & kegiatan yang dibatalkan tetap terlihat oleh pesertanya.
create policy "events: anggota baca kegiatan yang pernah diikuti"
  on public.events for select to authenticated
  using (exists (
    select 1 from public.registrations r
    where r.event_id = events.id and r.user_id = (select auth.uid())
  ));

create policy "events: admin baca semua"
  on public.events for select to authenticated
  using ((select public.is_admin()));

create policy "events: admin tambah"
  on public.events for insert to authenticated
  with check ((select public.is_admin()));

create policy "events: admin ubah"
  on public.events for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- FK registrations ON DELETE RESTRICT tetap mencegah hapus kalau ada pendaftar.
create policy "events: admin hapus"
  on public.events for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- registrations (tidak ada policy INSERT untuk anggota → wajib lewat RPC)
-- ---------------------------------------------------------------------------
create policy "registrations: anggota baca milik sendiri"
  on public.registrations for select to authenticated
  using (user_id = (select auth.uid()));

create policy "registrations: admin baca semua"
  on public.registrations for select to authenticated
  using ((select public.is_admin()));

-- Admin mengisi absensi (attended) dan bisa mengubah status bila perlu.
create policy "registrations: admin ubah"
  on public.registrations for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- announcements
-- ---------------------------------------------------------------------------
create policy "announcements: anggota baca yang sudah tayang"
  on public.announcements for select to authenticated
  using (publish_at <= now());

create policy "announcements: admin baca semua"
  on public.announcements for select to authenticated
  using ((select public.is_admin()));

create policy "announcements: admin tambah"
  on public.announcements for insert to authenticated
  with check ((select public.is_admin()));

create policy "announcements: admin ubah"
  on public.announcements for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "announcements: admin hapus"
  on public.announcements for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Fungsi: hanya yang perlu yang bisa dipanggil dari API
-- (Supabase memberi EXECUTE ke anon & authenticated secara default.)
-- ---------------------------------------------------------------------------
revoke execute on function public.register_for_event(uuid) from public, anon;
revoke execute on function public.cancel_registration(uuid) from public, anon;
revoke execute on function public.set_member_role(uuid, public.user_role) from public, anon;
grant execute on function public.register_for_event(uuid) to authenticated;
grant execute on function public.cancel_registration(uuid) to authenticated;
grant execute on function public.set_member_role(uuid, public.user_role) to authenticated;

grant execute on function public.get_community_stats() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.cancellation_deadline(timestamptz) to anon, authenticated;
grant execute on function public.normalize_whatsapp(text) to anon, authenticated;

-- Fungsi trigger tidak perlu bisa dipanggil langsung lewat API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_email_change() from public, anon, authenticated;
revoke execute on function public.sync_registered_count() from public, anon, authenticated;
