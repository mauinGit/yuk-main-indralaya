-- =============================================================================
-- Yuk Main Indralaya · Akun contoh (OPSIONAL, untuk pengujian)
-- Jalankan SETELAH migrasi + seed.sql. Membuat 2 akun yang langsung aktif:
--
--   Admin   : admin@yukmain.id   / admin123
--   Anggota : anggota@yukmain.id / anggota123
--
-- PENTING: password ini publik (tertulis di repo). Sebelum website dipakai
-- sungguhan, hapus akun ini (Authentication → Users) atau ganti password-nya,
-- lalu angkat admin asli dari halaman Admin → Anggota.
-- =============================================================================

do $$
declare
  v_accounts jsonb := '[
    {"email":"admin@yukmain.id","password":"admin123","full_name":"Admin Yuk Main","whatsapp":"081200000001","domicile":"Indralaya","role":"admin"},
    {"email":"anggota@yukmain.id","password":"anggota123","full_name":"Rina Maharani","whatsapp":"081200000002","domicile":"Indralaya Utara","role":"member"}
  ]';
  v_acc jsonb;
  v_id uuid;
begin
  for v_acc in select * from jsonb_array_elements(v_accounts) loop
    if exists (select 1 from auth.users where email = v_acc ->> 'email') then
      raise notice 'Lewati %, sudah ada.', v_acc ->> 'email';
      continue;
    end if;

    v_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      v_acc ->> 'email',
      extensions.crypt(v_acc ->> 'password', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object(
        'full_name', v_acc ->> 'full_name',
        'whatsapp', v_acc ->> 'whatsapp',
        'domicile', v_acc ->> 'domicile',
        'consent', true
      ),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_id, v_id::text,
      jsonb_build_object('sub', v_id::text, 'email', v_acc ->> 'email', 'email_verified', true),
      'email', now(), now(), now()
    );

    -- Profil dibuat otomatis oleh trigger on_auth_user_created; tinggal atur role.
    update public.profiles set role = (v_acc ->> 'role')::public.user_role where id = v_id;
  end loop;

  -- Anggota contoh ikut sesi Painting Art terdekat (akan datang) dan English Club yang sudah selesai (hadir).
  select id into v_id from auth.users where email = 'anggota@yukmain.id';
  insert into public.registrations (event_id, user_id, attended)
  select e.id, v_id, case when e.status = 'selesai' then true end
  from public.events e
  where e.id in (
      (select id from public.events where slug like 'painting-art-%' and status = 'published' order by starts_at limit 1),
      (select id from public.events where slug like 'english-club-%' and status = 'selesai' order by starts_at desc limit 1)
    )
    and not exists (select 1 from public.registrations r where r.event_id = e.id and r.user_id = v_id);
end;
$$;
