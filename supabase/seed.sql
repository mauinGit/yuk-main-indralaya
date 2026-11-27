-- =============================================================================
-- Yuk Main Indralaya · Data contoh
-- 4 kegiatan (kategori) + 6 sesi. Nama, deskripsi, dan foto sesi diambil dari
-- kategorinya; sesi hanya menyimpan waktu, tempat, kuota, dan biaya.
-- Tanggal dihitung relatif dari hari ini (WIB). Lokasi, PIC, dan harga = CONTOH.
-- =============================================================================

insert into public.categories (name, slug, description, image_url, color, sort_order)
values
  ('Painting Art', 'painting-art',
   'Melukis santai dengan akrilik dan cat air. Cocok untuk pemula, alat dan bahan disediakan, kamu tinggal datang dan berkarya.',
   '/placeholders/painting-art.svg', '#F26F21', 1),
  ('Memanah', 'memanah',
   'Latihan memanah dengan pendamping berpengalaman. Belajar posisi, teknik tarik, dan fokus, dengan busur latihan yang aman.',
   '/placeholders/memanah.svg', '#06415F', 2),
  ('Merajut', 'merajut',
   'Merajut dan merenda bareng sambil ngobrol. Dari teknik dasar sampai membuat gantungan kunci dan tas kecil.',
   '/placeholders/merajut.svg', '#6CB33F', 3),
  ('English Club', 'english-club',
   'Latihan ngobrol bahasa Inggris dengan suasana santai: games, diskusi topik ringan, dan simulasi percakapan sehari-hari.',
   '/placeholders/english-club.svg', '#135A80', 4);

do $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_sat   date;  -- Sabtu terdekat yang masih minimal 2 hari lagi
  s       record;
  v_cat   public.categories;
  v_id    uuid;
begin
  v_sat := v_today + ((6 - extract(isodow from v_today)::int + 7) % 7);
  if v_sat - v_today < 2 then
    v_sat := v_sat + 7;
  end if;

  for s in
    select * from (values
      -- slug kategori, hari (dari Sabtu acuan), mulai, selesai, hari batas, jam batas, lokasi, PIC, kuota, biaya, nominal, status
      ('painting-art', 0,   time '08:00', time '11:00', -1,  time '23:59', 'Pendopo Taman Kota Indralaya (lokasi contoh)',  'Kak Rani',  20, 'nominal', 35000, 'published'),
      ('memanah',      1,   time '07:00', time '09:30',  0,  time '20:00', 'Lapangan Olahraga Indralaya (lokasi contoh)',   'Kak Fajar', 12, 'nominal', 25000, 'published'),
      ('merajut',      0,   time '13:30', time '15:30', -1,  time '23:59', 'Kafe Baca Indralaya (lokasi contoh)',           'Kak Laras', 10, 'donasi',  null,  'published'),
      ('painting-art', 7,   time '08:00', time '11:00',  6,  time '23:59', 'Pendopo Taman Kota Indralaya (lokasi contoh)',  'Kak Rani',  20, 'nominal', 35000, 'published'),
      ('english-club', 7,   time '09:00', time '11:00',  6,  time '23:59', 'Perpustakaan Daerah Indralaya (lokasi contoh)', 'Kak Dimas', 25, 'gratis',  null,  'draft'),
      ('english-club', -14, time '09:00', time '11:00', -15, time '23:59', 'Perpustakaan Daerah Indralaya (lokasi contoh)', 'Kak Dimas', 25, 'gratis',  null,  'selesai')
    ) as t(cat, day, t_start, t_end, deadline_day, deadline_time, location, pic, quota, price, amount, status)
  loop
    select * into v_cat from public.categories where slug = s.cat;

    insert into public.events (slug, title, category_id, starts_at, ends_at, location, maps_url,
      pic_name, quota, registration_deadline, price_type, price_amount)
    values (
      s.cat || '-' || to_char(v_sat + s.day, 'YYYY-MM-DD'),
      v_cat.name, v_cat.id,
      ((v_sat + s.day) + s.t_start) at time zone 'Asia/Jakarta',
      ((v_sat + s.day) + s.t_end) at time zone 'Asia/Jakarta',
      s.location, 'https://maps.google.com/?q=Indralaya', s.pic, s.quota,
      ((v_sat + s.deadline_day) + s.deadline_time) at time zone 'Asia/Jakarta',
      s.price::public.price_type, s.amount
    )
    returning id into v_id;

    -- Kegiatan baru selalu draft; publish (dengan konfirmasi tutor) lalu set status akhir.
    if s.status <> 'draft' then
      update public.events set tutor_confirmed = true, status = 'published' where id = v_id;
      if s.status = 'selesai' then
        update public.events set status = 'selesai' where id = v_id;
      end if;
    end if;
  end loop;
end;
$$;
