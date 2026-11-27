-- =============================================================================
-- Yuk Main Indralaya · 05 · Dukungan login Google
-- Akun dari Google tidak membawa nomor WA, domisili, dan persetujuan data.
-- Anggota melengkapinya di halaman profil; persetujuan dicatat lewat RPC ini
-- (kolom consent_at tidak bisa diubah langsung oleh anggota).
-- =============================================================================

create function public.give_consent()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
     set consent_at = coalesce(consent_at, now())
   where id = (select auth.uid());
$$;

revoke execute on function public.give_consent() from public, anon;
grant execute on function public.give_consent() to authenticated;
