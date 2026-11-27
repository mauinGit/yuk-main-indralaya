-- =============================================================================
-- Yuk Main Indralaya · 02 · Fungsi, trigger, dan RPC
-- Pesan error ditulis dalam Bahasa Indonesia supaya bisa langsung ditampilkan.
-- Kode mesin dikirim lewat HINT (mis. 'quota_full') untuk dipetakan di aplikasi.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper umum
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function public.set_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_by := coalesce((select auth.uid()), new.created_by);
  return new;
end;
$$;

-- Apakah user yang sedang login adalah admin? Dipakai di policy RLS.
-- SECURITY DEFINER supaya bisa membaca profiles tanpa terkena RLS (tanpa rekursi).
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Batas pembatalan "sampai H-1" = pukul 00.00 WIB pada hari kegiatan.
create function public.cancellation_deadline(p_starts_at timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (date_trunc('day', p_starts_at at time zone 'Asia/Jakarta')) at time zone 'Asia/Jakarta';
$$;

-- ---------------------------------------------------------------------------
-- profiles: dibuat otomatis saat akun baru terdaftar
-- Data diambil dari metadata signUp: full_name, whatsapp, domicile, consent.
-- Dibuat toleran: data yang tidak valid disimpan sebagai NULL agar pendaftaran
-- akun tidak gagal; aplikasi memvalidasi lebih ketat sebelum memanggil signUp.
-- ---------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_domicile text := btrim(coalesce(v_meta ->> 'domicile', ''));
begin
  insert into public.profiles (id, full_name, email, whatsapp, domicile, consent_at)
  values (
    new.id,
    left(coalesce(
      nullif(btrim(v_meta ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Anggota'
    ), 100),
    lower(coalesce(new.email, '')),
    public.normalize_whatsapp(v_meta ->> 'whatsapp'),
    case when char_length(v_domicile) between 2 and 100 then v_domicile end,
    case when lower(coalesce(v_meta ->> 'consent', '')) in ('true', '1', 'yes') then now() end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Salin perubahan email dari auth.users ke profiles.
create function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = lower(coalesce(new.email, '')) where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- categories & announcements
-- ---------------------------------------------------------------------------
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger announcements_set_created_by
  before insert on public.announcements
  for each row execute function public.set_created_by();

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- events: aturan manajemen komunitas
--  • Kegiatan baru SELALU draft (tidak terlihat publik), tutor belum konfirmasi.
--  • Saat dipublish, catat siapa (published_by) dan kapan (published_at).
--  • registered_count hanya boleh diubah oleh trigger registrations.
--  • Kegiatan yang sudah punya pendaftar tidak bisa dikembalikan ke draft.
-- (Syarat "publish wajib tutor_confirmed" ada di CHECK constraint tabel.)
-- ---------------------------------------------------------------------------
create function public.enforce_event_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.tutor_confirmed := false;
    new.published_by := null;
    new.published_at := null;
    new.registered_count := 0;
    new.created_by := coalesce((select auth.uid()), new.created_by);
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  -- UPDATE ------------------------------------------------------------------
  -- Perubahan langsung (bukan dari trigger registrations) diabaikan.
  if new.registered_count is distinct from old.registered_count and pg_trigger_depth() <= 1 then
    new.registered_count := old.registered_count;
  end if;

  if new.status = 'published' and old.status is distinct from 'published' then
    new.published_at := now();
    new.published_by := (select auth.uid());
  else
    new.published_at := old.published_at;
    new.published_by := old.published_by;
  end if;

  if new.status = 'draft' and old.status <> 'draft'
     and exists (select 1 from public.registrations r where r.event_id = old.id) then
    raise exception using
      message = 'Kegiatan yang sudah punya pendaftar tidak bisa dikembalikan ke draft. Batalkan kegiatan bila perlu.',
      hint = 'has_registrations',
      errcode = 'P0001';
  end if;

  new.created_by := old.created_by;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger events_enforce_rules
  before insert or update on public.events
  for each row execute function public.enforce_event_rules();

-- ---------------------------------------------------------------------------
-- registrations: jaga konsistensi & hitung ulang registered_count
-- ---------------------------------------------------------------------------
create function public.guard_registration_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_id <> old.event_id or new.user_id <> old.user_id then
    raise exception using
      message = 'Pendaftaran tidak bisa dipindahkan ke kegiatan atau anggota lain.',
      hint = 'immutable_registration',
      errcode = 'P0001';
  end if;

  if new.status = 'cancelled' and old.status = 'registered' then
    new.cancelled_at := coalesce(new.cancelled_at, now());
  elsif new.status = 'registered' and old.status = 'cancelled' then
    new.cancelled_at := null;
    new.registered_at := now();
  end if;

  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger registrations_guard_update
  before update on public.registrations
  for each row execute function public.guard_registration_update();

-- Menambah/mengurangi events.registered_count. UPDATE pada baris events
-- mengunci baris itu, dan CHECK events_registered_within_quota menolak
-- perubahan yang membuat pendaftar melebihi kuota — apa pun jalurnya.
create function public.sync_registered_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_delta integer := 0;
  v_event uuid;
begin
  if tg_op = 'INSERT' then
    v_event := new.event_id;
    if new.status = 'registered' then v_delta := 1; end if;
  elsif tg_op = 'DELETE' then
    v_event := old.event_id;
    if old.status = 'registered' then v_delta := -1; end if;
  else
    v_event := new.event_id;
    if old.status <> new.status then
      v_delta := case when new.status = 'registered' then 1 else -1 end;
    end if;
  end if;

  if v_delta <> 0 then
    update public.events
       set registered_count = registered_count + v_delta
     where id = v_event;
  end if;

  return null;
end;
$$;

create trigger registrations_sync_count
  after insert or update of status or delete on public.registrations
  for each row execute function public.sync_registered_count();

-- ---------------------------------------------------------------------------
-- RPC: daftar kegiatan (atomik)
-- Baris kegiatan dikunci dengan SELECT ... FOR UPDATE, sehingga pendaftaran
-- yang datang bersamaan diproses bergiliran. Kursi terakhir hanya bisa
-- didapat satu orang; sisanya menerima error 'quota_full'.
-- ---------------------------------------------------------------------------
create function public.register_for_event(p_event_id uuid)
returns public.registrations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_event public.events;
  v_profile public.profiles;
  v_reg public.registrations;
begin
  if v_user is null then
    raise exception using message = 'Silakan masuk dulu untuk ikut kegiatan.',
      hint = 'not_authenticated', errcode = 'P0001';
  end if;

  select * into v_profile from public.profiles where id = v_user;
  if not found then
    raise exception using message = 'Profil kamu tidak ditemukan. Coba keluar lalu masuk lagi.',
      hint = 'profile_missing', errcode = 'P0001';
  end if;
  if v_profile.whatsapp is null then
    raise exception using message = 'Lengkapi nomor WhatsApp di profil dulu, ya.',
      hint = 'profile_incomplete', errcode = 'P0001';
  end if;

  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    raise exception using message = 'Kegiatan tidak ditemukan.',
      hint = 'not_found', errcode = 'P0001';
  end if;
  if v_event.status <> 'published' then
    raise exception using message = 'Kegiatan ini sedang tidak membuka pendaftaran.',
      hint = 'not_open', errcode = 'P0001';
  end if;
  if now() > v_event.registration_deadline or now() >= v_event.starts_at then
    raise exception using message = 'Pendaftaran untuk kegiatan ini sudah ditutup.',
      hint = 'deadline_passed', errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.registrations
    where event_id = p_event_id and user_id = v_user and status = 'registered'
  ) then
    raise exception using message = 'Kamu sudah terdaftar di kegiatan ini.',
      hint = 'already_registered', errcode = 'P0001';
  end if;
  if v_event.registered_count >= v_event.quota then
    raise exception using message = 'Maaf, kuota kegiatan ini sudah penuh.',
      hint = 'quota_full', errcode = 'P0001';
  end if;

  -- Pernah daftar lalu batal? Aktifkan lagi baris lama supaya riwayat tetap rapi.
  update public.registrations
     set status = 'registered', attended = null
   where id = (
     select id from public.registrations
     where event_id = p_event_id and user_id = v_user and status = 'cancelled'
     order by created_at desc
     limit 1
   )
  returning * into v_reg;

  if not found then
    insert into public.registrations (event_id, user_id)
    values (p_event_id, v_user)
    returning * into v_reg;
  end if;

  return v_reg;
exception
  when unique_violation then
    raise exception using message = 'Kamu sudah terdaftar di kegiatan ini.',
      hint = 'already_registered', errcode = 'P0001';
  when check_violation then
    raise exception using message = 'Maaf, kuota kegiatan ini sudah penuh.',
      hint = 'quota_full', errcode = 'P0001';
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: batalkan pendaftaran sendiri (maksimal H-1)
-- ---------------------------------------------------------------------------
create function public.cancel_registration(p_event_id uuid)
returns public.registrations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_event public.events;
  v_reg public.registrations;
begin
  if v_user is null then
    raise exception using message = 'Silakan masuk dulu.',
      hint = 'not_authenticated', errcode = 'P0001';
  end if;

  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    raise exception using message = 'Kegiatan tidak ditemukan.',
      hint = 'not_found', errcode = 'P0001';
  end if;

  select * into v_reg from public.registrations
   where event_id = p_event_id and user_id = v_user and status = 'registered'
   for update;
  if not found then
    raise exception using message = 'Kamu tidak terdaftar di kegiatan ini.',
      hint = 'not_registered', errcode = 'P0001';
  end if;

  if now() >= public.cancellation_deadline(v_event.starts_at) then
    raise exception using message = 'Pembatalan hanya bisa dilakukan paling lambat H-1 sebelum kegiatan.',
      hint = 'cancel_closed', errcode = 'P0001';
  end if;

  update public.registrations
     set status = 'cancelled', cancelled_at = now()
   where id = v_reg.id
  returning * into v_reg;

  return v_reg;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: ubah role anggota (khusus admin)
-- ---------------------------------------------------------------------------
create function public.set_member_role(p_user_id uuid, p_role public.user_role)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_admin() then
    raise exception using message = 'Hanya admin yang bisa mengubah role.',
      hint = 'forbidden', errcode = '42501';
  end if;

  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception using message = 'Anggota tidak ditemukan.',
      hint = 'not_found', errcode = 'P0001';
  end if;

  if v_profile.role = 'admin' and p_role = 'member'
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception using message = 'Minimal harus ada satu admin.',
      hint = 'last_admin', errcode = 'P0001';
  end if;

  update public.profiles set role = p_role where id = p_user_id
  returning * into v_profile;
  return v_profile;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: angka komunitas untuk landing page (boleh dibaca publik)
-- "Terlaksana" = status selesai, atau published yang waktunya sudah lewat.
-- ---------------------------------------------------------------------------
create function public.get_community_stats()
returns table (member_count bigint, events_held bigint, active_categories bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.profiles),
    (select count(*) from public.events
      where status = 'selesai' or (status = 'published' and ends_at < now())),
    (select count(*) from public.categories where is_active);
$$;
