-- =============================================================================
-- Yuk Main Indralaya · 01 · Skema dasar
-- Semua waktu disimpan sebagai timestamptz (UTC di database) dan ditampilkan
-- dalam zona Asia/Jakarta (WIB) di aplikasi.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enum
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('member', 'admin');
create type public.event_type as enum ('rutin', 'khusus');
create type public.event_status as enum ('draft', 'published', 'selesai', 'dibatalkan');
create type public.price_type as enum ('gratis', 'nominal', 'donasi');
create type public.registration_status as enum ('registered', 'cancelled');

-- ---------------------------------------------------------------------------
-- Helper: normalisasi nomor WhatsApp Indonesia → 628xxxxxxxxx
-- Menerima 08xx, 8xx, 628xx, +62 8xx (spasi/strip diabaikan).
-- Mengembalikan NULL kalau formatnya tidak valid.
-- ---------------------------------------------------------------------------
create function public.normalize_whatsapp(p_input text)
returns text
language sql
immutable
set search_path = ''
as $$
  with digits as (
    select regexp_replace(coalesce(p_input, ''), '[^0-9]', '', 'g') as d
  ), normalized as (
    select case
      when d like '08%' then '62' || substr(d, 2)
      when d like '628%' then d
      when d like '8%' then '62' || d
      else null
    end as n
    from digits
  )
  select case when n ~ '^628[0-9]{8,11}$' then n end from normalized;
$$;

-- ---------------------------------------------------------------------------
-- profiles: satu baris per akun (id = auth.users.id)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 1 and 100),
  email       text not null,
  whatsapp    text check (whatsapp is null or whatsapp ~ '^628[0-9]{8,11}$'),
  domicile    text check (domicile is null or char_length(domicile) between 2 and 100),
  role        public.user_role not null default 'member',
  consent_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on column public.profiles.whatsapp is 'Format ternormalisasi 628xxxxxxxxx (tanpa + dan spasi).';
comment on column public.profiles.consent_at is 'Waktu anggota menyetujui data dipakai untuk urusan kegiatan.';

create index profiles_role_idx on public.profiles (role);
create index profiles_created_at_idx on public.profiles (created_at desc);

-- ---------------------------------------------------------------------------
-- categories: jenis kegiatan (Painting Art, Memanah, ...)
-- ---------------------------------------------------------------------------
create table public.categories (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(name) between 2 and 60),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description    text,
  image_url      text,
  schedule_note  text check (schedule_note is null or char_length(schedule_note) <= 80),
  color          text not null default '#06415F' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_active      boolean not null default true,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on column public.categories.schedule_note is 'Teks jadwal rutin dari admin, mis. "Tiap Sabtu pagi".';

create unique index categories_name_lower_key on public.categories (lower(name));

-- ---------------------------------------------------------------------------
-- events: satu sesi/kegiatan
-- ---------------------------------------------------------------------------
create table public.events (
  id                     uuid primary key default gen_random_uuid(),
  slug                   text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title                  text not null check (char_length(title) between 3 and 120),
  category_id            uuid not null references public.categories (id) on delete restrict,
  type                   public.event_type not null default 'rutin',
  description            text not null default '',
  cover_url              text,
  starts_at              timestamptz not null,
  ends_at                timestamptz not null,
  location               text not null check (char_length(location) between 2 and 200),
  maps_url               text check (maps_url is null or maps_url ~* '^https?://'),
  pic_name               text not null check (char_length(pic_name) between 2 and 100),
  quota                  integer not null check (quota between 1 and 1000),
  registered_count       integer not null default 0,
  registration_deadline  timestamptz not null,
  price_type             public.price_type not null default 'gratis',
  price_amount           integer,
  is_featured            boolean not null default false,
  status                 public.event_status not null default 'draft',
  tutor_confirmed        boolean not null default false,
  published_by           uuid references public.profiles (id) on delete set null,
  published_at           timestamptz,
  created_by             uuid references public.profiles (id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint events_time_order
    check (ends_at > starts_at),
  constraint events_deadline_before_start
    check (registration_deadline <= starts_at),
  -- Pengaman terakhir kuota: jumlah pendaftar aktif tidak pernah melebihi kuota.
  -- Ini juga mencegah admin menurunkan kuota di bawah jumlah pendaftar.
  constraint events_registered_within_quota
    check (registered_count between 0 and quota),
  -- Aturan komunitas: publish hanya kalau tutor/PIC sudah konfirmasi.
  constraint events_published_requires_tutor
    check (status <> 'published' or tutor_confirmed),
  constraint events_price_consistency
    check (
      (price_type = 'nominal' and price_amount is not null and price_amount > 0)
      or (price_type <> 'nominal' and price_amount is null)
    )
);

comment on column public.events.registered_count is 'Jumlah pendaftar aktif. Hanya diubah oleh trigger registrations — jangan diubah manual.';
comment on column public.events.registration_deadline is 'Batas akhir pendaftaran (biasanya H-1 23.59 WIB).';

create index events_status_starts_at_idx on public.events (status, starts_at);
create index events_category_starts_at_idx on public.events (category_id, starts_at);
create index events_featured_idx on public.events (starts_at) where is_featured and status = 'published';

-- ---------------------------------------------------------------------------
-- registrations: pendaftaran anggota ke kegiatan
-- ---------------------------------------------------------------------------
create table public.registrations (
  id             uuid primary key default gen_random_uuid(),
  -- RESTRICT: kegiatan yang sudah punya pendaftar tidak bisa dihapus.
  event_id       uuid not null references public.events (id) on delete restrict,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  status         public.registration_status not null default 'registered',
  attended       boolean,
  registered_at  timestamptz not null default now(),
  cancelled_at   timestamptz,
  created_at     timestamptz not null default now(),

  constraint registrations_cancel_consistency
    check ((status = 'cancelled') = (cancelled_at is not null))
);

comment on column public.registrations.attended is 'NULL = belum diabsen, true = hadir, false = tidak hadir.';
comment on column public.registrations.registered_at is 'Waktu daftar terakhir (diperbarui kalau mendaftar lagi setelah batal).';

-- Satu user hanya boleh punya satu pendaftaran aktif per kegiatan.
create unique index registrations_one_active_per_user
  on public.registrations (event_id, user_id)
  where status = 'registered';

create index registrations_user_idx on public.registrations (user_id, registered_at desc);
create index registrations_event_status_idx on public.registrations (event_id, status);
create index registrations_registered_at_idx on public.registrations (registered_at desc);

-- ---------------------------------------------------------------------------
-- announcements: pengumuman admin untuk dashboard anggota
-- ---------------------------------------------------------------------------
create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 120),
  body        text not null check (char_length(body) between 1 and 5000),
  publish_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index announcements_publish_at_idx on public.announcements (publish_at desc);
