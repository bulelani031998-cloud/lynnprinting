-- =====================================================
-- STORAGE BUCKETS
-- =====================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('site-images', 'site-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('artwork', 'artwork', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------- site-images: public read (by URL), admin write ----------
create policy "site_images_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-images' and public.is_admin());

create policy "site_images_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-images' and public.is_admin());

create policy "site_images_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-images' and public.is_admin())
  with check (bucket_id = 'site-images' and public.is_admin());

create policy "site_images_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-images' and public.is_admin());

-- ---------- artwork: anyone uploads into their own folder, only owner/admin read ----------
-- Visitors without an account upload into the "anon" folder.
-- Logged-in customers upload into a folder named after their user id.
create policy "artwork_insert" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'artwork'
    and (
      (storage.foldername(name))[1] = 'anon'
      or (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "artwork_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'artwork'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "artwork_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'artwork' and public.is_admin());