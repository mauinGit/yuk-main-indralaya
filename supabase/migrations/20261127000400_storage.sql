-- =============================================================================
-- Yuk Main Indralaya · 04 · Storage foto kegiatan & kategori
-- Bucket publik (gambar bisa dilihat siapa saja lewat URL publik),
-- tapi hanya admin yang boleh upload, mengganti, atau menghapus.
-- Struktur path: events/<uuid>.webp, categories/<uuid>.webp
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "media: admin lihat daftar file"
  on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin ganti file"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admin hapus file"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
