drop policy if exists "Admins can manage catalog entries" on public.catalog_entries;
create policy "Admins can manage catalog entries"
  on public.catalog_entries
  for all
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com');

drop policy if exists "Admins can upload catalog images" on storage.objects;
create policy "Admins can upload catalog images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  );

drop policy if exists "Admins can update catalog images" on storage.objects;
create policy "Admins can update catalog images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  )
  with check (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  );

drop policy if exists "Admins can delete catalog images" on storage.objects;
create policy "Admins can delete catalog images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'catalog-images'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'flauntberriesbykajal@gmail.com'
  );
